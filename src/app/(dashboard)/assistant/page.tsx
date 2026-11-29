"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  getToolName,
  isToolUIPart,
  type UIMessage,
} from "ai";
import { Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LoadingRing } from "@/components/shared/loading-ring";

import {
  getAiProfilesStatus,
  type AiProfileStatus,
} from "@/actions/ai.actions";
import { getTransactionCount } from "@/actions/transactions.actions";
import { ProfileSwitcher } from "@/components/assistant/profile-switcher";

import {
  ChatMessageBubble,
  getToolLabels,
  type ChatMessageData,
  type ToolActivity,
  type ToolOutput,
} from "@/components/assistant/chat-message";
import { ChatInput } from "@/components/assistant/chat-input";
import { ChatErrorBanner } from "@/components/assistant/chat-error-banner";
import {
  AiNotConfiguredState,
  EmptyConversation,
  NoTransactionDataState,
} from "@/components/assistant/empty-states";
import {
  capMessageCount,
  MAX_PERSISTED_MESSAGES,
  useChatPersistence,
} from "@/hooks/use-chat-persistence";
import {
  collectFirstSeen,
  mergeMessageMetadata,
  readMessageMetadata,
} from "@/lib/ai/tool-steps";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Joins every `text` part of a UI message into a single Markdown string. */
function extractText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

function isUserOrAssistant(
  message: UIMessage
): message is UIMessage & { role: "user" | "assistant" } {
  return message.role === "user" || message.role === "assistant";
}

/**
 * How many of the most recent assistant messages keep ALL their parts —
 * text AND tool parts, `input`/`output`/`state`/`toolCallId` and (critically
 * for Gemini 3 tool-call replay) `callProviderMetadata` — verbatim when
 * building the outgoing request. Every older assistant message is stripped
 * to text only (see `stripToTextParts` below).
 *
 * This is a payload-size-vs-fidelity tradeoff, not a correctness knob: tool
 * parts can carry dozens of transaction rows each, so replaying every past
 * tool call on every turn would make the request body grow without bound
 * over a long conversation. Two turns is enough for the common "and how
 * much of that was X?" follow-up (the model still has the exact rows/
 * aggregate it just fetched) while keeping the body bounded. Older evidence
 * is dropped outright rather than replaced with a summary string —
 * describing data in a slot where the model expects actual data is exactly
 * the kind of gap that produces fabricated numbers (see the grounding rules
 * in `system-prompt.ts`). Dropping is honest: it just forces a re-query.
 */
export const RECENT_ASSISTANT_MESSAGES_WITH_TOOLS = 2;

/**
 * Caps the outgoing history length. Reuses `use-chat-persistence.ts`'s
 * `MAX_PERSISTED_MESSAGES` rather than inventing a second, independent
 * number — the two caps exist for the exact same reason (`route.ts`'s
 * `MAX_MESSAGES = 50`, checked BEFORE that route's own `trimToRecentPairs`
 * trims history) and must not silently diverge from each other or from the
 * server constant, which lives in a third file this hook/page pair can't
 * import from (`route.ts` is server-only).
 *
 * By the time `buildOutgoingMessages` runs, `useChat`'s `sendMessage` has
 * already pushed the in-flight user message — the question this very
 * request is answering — onto `messages` (see `AbstractChat.sendMessage` in
 * the `ai` package: it calls `state.pushMessage` before `makeRequest`, and
 * the transport's `prepareSendMessagesRequest` reads `state.messages`
 * afterward). So capping `relevant` to `MAX_OUTGOING_MESSAGES` here bounds
 * the TOTAL outgoing count — in-flight question included — not just the
 * answered history before it. `MAX_OUTGOING_MESSAGES` (40) is kept
 * comfortably under the server's `MAX_MESSAGES` (50) specifically so this
 * holds with margin to spare even before `trimToRecentPairs` ever runs
 * server-side. If either number changes, re-check that
 * `MAX_OUTGOING_MESSAGES < MAX_MESSAGES` still holds.
 */
const MAX_OUTGOING_MESSAGES = MAX_PERSISTED_MESSAGES;

/** Returns a copy of `message` containing only its `text` parts. */
function stripToTextParts(message: UIMessage): UIMessage {
  return {
    ...message,
    parts: message.parts.filter((part) => part.type === "text"),
  };
}

/**
 * Builds the outgoing message list for the chat request: user/assistant
 * messages only, capped to the most recent `MAX_OUTGOING_MESSAGES` (see that
 * constant's doc comment for why this cap exists and how it relates to the
 * server's `MAX_MESSAGES`), with tool parts preserved solely on the most
 * recent `RECENT_ASSISTANT_MESSAGES_WITH_TOOLS` assistant turns *of that
 * capped list* (see that constant's doc comment). User messages never carry
 * tool parts, so stripping them to text is a no-op beyond dropping any stray
 * reasoning/step parts.
 */
function buildOutgoingMessages(messages: UIMessage[]): UIMessage[] {
  const relevant = capMessageCount(
    messages.filter(isUserOrAssistant),
    MAX_OUTGOING_MESSAGES
  );
  // Selected by POSITION (index into `relevant`), not by `id`: `id`s are
  // expected to be stable/unique in practice, but keying a "most recent N"
  // selection off a value that *could* collide (rather than the position
  // that unambiguously defines "most recent") would let two same-id
  // assistant messages both wrongly keep full tool parts if that assumption
  // ever broke. Indexing directly matches the stated intent below.
  const assistantIndices = relevant.reduce<number[]>((acc, m, index) => {
    if (m.role === "assistant") acc.push(index);
    return acc;
  }, []);
  const recentAssistantIndices = new Set(
    assistantIndices.slice(-RECENT_ASSISTANT_MESSAGES_WITH_TOOLS)
  );

  return relevant.map((m, index) => {
    if (m.role === "assistant" && recentAssistantIndices.has(index)) {
      return m;
    }
    return stripToTextParts(m);
  });
}

function deriveToolStatus(state: string): ToolActivity["status"] {
  if (state === "output-available") return "complete";
  if (state === "output-error") return "error";
  return "running";
}

type PageStatus = "loading" | "not-configured" | "no-data" | "ready";

/** Delay before the page-status loading ring appears (spec 9.5). */
const LOADING_RING_DELAY_MS = 300;

const EMPTY_SEEN: Readonly<Record<string, number>> = {};

const THINKING_MESSAGE: ChatMessageData = {
  id: "__thinking__",
  role: "assistant",
  content: "",
  timestamp: new Date(0).toISOString(),
  isStreaming: true,
  toolActivities: [],
  toolOutputs: [],
  parts: [],
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AssistantPage(): React.JSX.Element {
  const [pageStatus, setPageStatus] = useState<PageStatus>("loading");
  const [showRing, setShowRing] = useState(false);
  const [profiles, setProfiles] = useState<AiProfileStatus[]>([]);

  const [input, setInput] = useState("");
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  // Tracks the specific error instance the user dismissed, so a *new* error
  // (a different object reference) is shown again even if a previous one
  // was dismissed. Derived during render instead of via an effect + setState.
  const [dismissedError, setDismissedError] = useState<Error | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const clearButtonRef = useRef<HTMLButtonElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  // First time each step of the in-flight answer was seen (toolCallId ->
  // ms). Written into `metadata.stepSeenAt` once the answer settles.
  const seenRef = useRef<{
    id: string | null;
    seen: Readonly<Record<string, number>>;
  }>({ id: null, seen: EMPTY_SEEN });

  const {
    initialMessages,
    restoredMessages,
    hasHydrated,
    persist,
    getTimestamp,
    clear: clearPersisted,
  } = useChatPersistence();

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            messages: buildOutgoingMessages(messages),
          },
        }),
      }),
    []
  );

  const {
    messages,
    sendMessage,
    status,
    error,
    regenerate,
    setMessages,
    clearError,
    stop,
  } = useChat({
    messages: initialMessages,
    transport,
  });

  const isBusy = status === "streaming" || status === "submitted";

  // Apply a localStorage-restored conversation *after* mount, once hydration
  // has finished. `useChat`'s `messages` option only seeds the chat on its
  // very first construction (it is not a controlled prop), so `useChat` is
  // always seeded with the hydration-safe `initialMessages` ([]) above, and
  // any restored conversation is applied imperatively here via
  // `setMessages` — a normal post-hydration client update, not part of the
  // initial render, so it can never cause a hydration mismatch.
  //
  // Applied once only: the stored snapshot is refreshed by every later write
  // (the persist effect below), and re-applying it would overwrite newer
  // state and loop.
  const restoreAppliedRef = useRef(false);
  useEffect(() => {
    if (!hasHydrated || restoreAppliedRef.current) return;
    restoreAppliedRef.current = true;
    if (restoredMessages && restoredMessages.length > 0) {
      setMessages(restoredMessages);
    }
  }, [hasHydrated, restoredMessages, setMessages]);

  // ---------------------------------------------------------------------------
  // Load AI config status + transaction count once on mount to decide the
  // page-level state priority: not-configured -> no-data -> conversation.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const [profilesStatus, txCount] = await Promise.all([
          getAiProfilesStatus(),
          getTransactionCount(undefined, { excludeInternal: true }),
        ]);
        if (cancelled) return;

        if (profilesStatus.profiles.length === 0) {
          setPageStatus("not-configured");
          return;
        }
        setProfiles(profilesStatus.profiles);

        if (txCount === 0) {
          setPageStatus("no-data");
          return;
        }
        setPageStatus("ready");
      } catch (err) {
        console.error("Failed to load assistant page context:", err);
        if (!cancelled) setPageStatus("not-configured");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // The thread shows nothing for the first 300 ms, then a centred ring.
  useEffect(() => {
    if (pageStatus !== "loading") return;
    const timer = setTimeout(() => setShowRing(true), LOADING_RING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pageStatus]);

  // Re-fetches profile status after the header switcher changes the active
  // profile, so its label/checkmark reflect the new active profile without
  // a full page reload. The next message sent will use the new provider —
  // `getActiveAiProfile()` (server) always resolves the on-disk
  // `activeProfileId` at request time.
  const refreshProfiles = useCallback(async (): Promise<void> => {
    try {
      const status = await getAiProfilesStatus();
      setProfiles(status.profiles);
    } catch (err) {
      console.error("Failed to refresh AI profiles:", err);
    }
  }, []);

  // Focus the composer once the conversation surface becomes available.
  useEffect(() => {
    if (pageStatus === "ready") {
      inputRef.current?.focus();
    }
  }, [pageStatus]);

  // Focus returns to the composer when an answer completes or is stopped:
  // while busy the textarea is disabled, which blurs it.
  const wasBusyRef = useRef(false);
  useEffect(() => {
    if (wasBusyRef.current && !isBusy) {
      inputRef.current?.focus();
    }
    wasBusyRef.current = isBusy;
  }, [isBusy]);

  // Remember when each step of the in-flight answer first appeared.
  useEffect(() => {
    if (!isBusy) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant") return;
    const tracked = seenRef.current;
    const prev = tracked.id === last.id ? tracked.seen : EMPTY_SEEN;
    const next = collectFirstSeen(last.parts, prev);
    if (tracked.id !== last.id || next !== prev) {
      seenRef.current = { id: last.id, seen: next };
    }
  }, [messages, isBusy]);

  // Adds `patch` to the last assistant message's metadata (plus the step
  // first-seen times collected while it ran).
  const patchLastAssistantMetadata = useCallback(
    (patch: { stopped?: true; interrupted?: true }): void => {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== "assistant") return prev;
        const { id, seen } = seenRef.current;
        const stepSeenAt =
          id === last.id && seen !== EMPTY_SEEN ? seen : undefined;
        return [
          ...prev.slice(0, -1),
          {
            ...last,
            metadata: mergeMessageMetadata(last.metadata, {
              ...patch,
              ...(stepSeenAt ? { stepSeenAt } : {}),
            }),
          },
        ];
      });
    },
    [setMessages]
  );

  // An answer cut off by an error is marked, so the flag survives a reload
  // and a later follow-up.
  useEffect(() => {
    if (!error || isBusy) return;
    patchLastAssistantMetadata({ interrupted: true });
  }, [error, isBusy, patchLastAssistantMetadata]);

  // A finished answer keeps when its steps appeared.
  useEffect(() => {
    if (isBusy || error) return;
    const { id, seen } = seenRef.current;
    if (id === null || seen === EMPTY_SEEN) return;
    seenRef.current = { id: null, seen: EMPTY_SEEN };
    setMessages((prev) => {
      const index = prev.findIndex((m) => m.id === id);
      if (index < 0 || prev[index].role !== "assistant") return prev;
      const next = prev.slice();
      next[index] = {
        ...prev[index],
        metadata: mergeMessageMetadata(prev[index].metadata, {
          stepSeenAt: seen,
        }),
      };
      return next;
    });
  }, [isBusy, error, setMessages]);

  // Persist the conversation once it settles (skip mid-stream to avoid
  // writing partial tokens and excessive localStorage churn).
  useEffect(() => {
    if (isBusy) return;
    persist(messages);
  }, [messages, isBusy, persist]);

  // ---------------------------------------------------------------------------
  // Derived display data
  // ---------------------------------------------------------------------------

  const chatMessages: ChatMessageData[] = useMemo(() => {
    const filtered = messages.filter(isUserOrAssistant);
    return filtered.map((m, index) => {
      const isLast = index === filtered.length - 1;
      const isStreaming =
        m.role === "assistant" && isLast && status === "streaming";
      const toolParts = m.parts.filter(isToolUIPart);
      const toolActivities: ToolActivity[] = toolParts.map((part) => {
        const toolName = getToolName(part);
        const labels = getToolLabels(toolName);
        return {
          toolCallId: part.toolCallId,
          toolName,
          runningLabel: labels.running,
          completeLabel: labels.complete,
          errorLabel: labels.error,
          status: deriveToolStatus(part.state),
        };
      });
      const toolOutputs: ToolOutput[] = toolParts
        .filter((part) => part.state === "output-available")
        .map((part) => ({
          toolCallId: part.toolCallId,
          toolName: getToolName(part),
          output: part.output,
        }));
      const meta = readMessageMetadata(m.metadata);
      // The error shows on the last answer at once; the flag is persisted
      // through the metadata (see the effect above).
      const interrupted =
        m.role === "assistant" &&
        !isStreaming &&
        (meta.interrupted === true || (isLast && Boolean(error)));

      return {
        id: m.id,
        role: m.role,
        content: extractText(m),
        timestamp: getTimestamp(m.id),
        isStreaming,
        toolActivities,
        toolOutputs,
        parts: m.parts,
        metadata: m.metadata,
        stopped: meta.stopped === true,
        interrupted,
      };
    });
  }, [messages, status, error, getTimestamp]);

  const showThinkingBubble =
    status === "submitted" &&
    (chatMessages.length === 0 ||
      chatMessages[chatMessages.length - 1]?.role === "user");

  const hasThread = chatMessages.length > 0 || showThinkingBubble;

  // The scrollbar gutter is taken off the thread column's right padding so
  // its right edge lines up with the header and the composer.
  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const measure = (): void => {
      el.style.setProperty(
        "--bk-as-sbw",
        `${Math.max(0, el.offsetWidth - el.clientWidth)}px`
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageStatus]);

  // Instant scroll-to-bottom the first time the message list becomes
  // visible (e.g. a restored conversation on initial load) — runs
  // synchronously after the DOM update but before the browser paints, so
  // there's no visible top-to-bottom jump. Waits for localStorage hydration
  // to finish (and, if a conversation was restored, for it to actually land
  // in `chatMessages`).
  const hasInitialScrolledRef = useRef(false);
  useLayoutEffect(() => {
    if (hasInitialScrolledRef.current) return;
    if (!hasHydrated) return;
    const restorePending =
      restoredMessages !== null &&
      restoredMessages.length > 0 &&
      chatMessages.length === 0;
    if (restorePending) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    hasInitialScrolledRef.current = true;
  }, [
    pageStatus,
    chatMessages.length,
    showThinkingBubble,
    hasHydrated,
    restoredMessages,
  ]);

  // Follow new content, unless the person scrolled up more than 100px.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && shouldAutoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chatMessages, showThinkingBubble]);

  const handleScroll = useCallback((): void => {
    const el = scrollContainerRef.current;
    if (!el) return;
    shouldAutoScrollRef.current =
      el.scrollTop + el.clientHeight >= el.scrollHeight - 100;
  }, []);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleSend = useCallback((): void => {
    const trimmed = input.trim();
    if (trimmed === "" || isBusy) return;
    shouldAutoScrollRef.current = true;
    void sendMessage({ text: trimmed });
    setInput("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [input, isBusy, sendMessage]);

  const handleStop = useCallback((): void => {
    void stop();
    patchLastAssistantMetadata({ stopped: true });
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [stop, patchLastAssistantMetadata]);

  const handleStarterClick = useCallback(
    (prompt: string): void => {
      if (isBusy) return;
      shouldAutoScrollRef.current = true;
      void sendMessage({ text: prompt });
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [isBusy, sendMessage]
  );

  const handleClearConfirm = useCallback((): void => {
    setMessages([]);
    clearPersisted();
    clearError();
    setClearDialogOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [setMessages, clearPersisted, clearError]);

  const handleRetry = useCallback((): void => {
    clearError();
    void regenerate();
  }, [clearError, regenerate]);

  const handleDismissError = useCallback((): void => {
    setDismissedError(error ?? null);
  }, [error]);

  // The error callout shows the current error unless the user already
  // dismissed this exact error instance (a later, distinct error re-shows it).
  const displayedError = error && error !== dismissedError ? error : null;

  const showClear = pageStatus === "ready";

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="bk-as-page" data-fullheight>
      <header className="bk-as-header bk-as-col">
        <h1 className="bk-page-title">Assistant</h1>
        {pageStatus === "not-configured" ? (
          <Badge variant="warning">Not configured</Badge>
        ) : profiles.length > 0 ? (
          <ProfileSwitcher profiles={profiles} onSwitched={refreshProfiles} />
        ) : null}
        {showClear ? (
          <div className="bk-as-header-end">
            <Button
              ref={clearButtonRef}
              type="button"
              variant="ghost"
              size="sm"
              className="bk-as-clear"
              disabled={chatMessages.length === 0}
              aria-label="Clear conversation"
              onClick={() => setClearDialogOpen(true)}
            >
              <Trash2 aria-hidden="true" />
              <span className="bk-as-clear-label">Clear</span>
            </Button>
          </div>
        ) : null}
      </header>

      <ConfirmDialog
        open={clearDialogOpen}
        onOpenChange={setClearDialogOpen}
        title="Clear this conversation?"
        description="This cannot be undone."
        confirmLabel="Clear"
        tone="danger"
        onConfirm={handleClearConfirm}
        returnFocusRef={clearButtonRef}
      />

      {pageStatus === "loading" &&
        (showRing ? (
          <div className="bk-as-loading" role="status">
            <LoadingRing />
            <span className="bk-sr-only">Loading</span>
          </div>
        ) : (
          <div className="bk-as-loading" />
        ))}

      {pageStatus === "not-configured" && <AiNotConfiguredState />}
      {pageStatus === "no-data" && <NoTransactionDataState />}

      {pageStatus === "ready" && (
        <>
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Conversation"
            tabIndex={0}
            className="bk-as-thread"
          >
            <div className="bk-as-thread-inner bk-as-col">
              {!hasThread && (
                <EmptyConversation onSelect={handleStarterClick} />
              )}
              {chatMessages.map((message) => (
                <ChatMessageBubble key={message.id} message={message} />
              ))}
              {showThinkingBubble && (
                <ChatMessageBubble
                  key={THINKING_MESSAGE.id}
                  message={THINKING_MESSAGE}
                />
              )}
            </div>
          </div>

          <div className="bk-as-dock bk-as-col">
            {displayedError && (
              <ChatErrorBanner
                error={displayedError}
                onRetry={handleRetry}
                onDismiss={handleDismissError}
              />
            )}
            <ChatInput
              ref={inputRef}
              value={input}
              onChange={setInput}
              onSend={handleSend}
              onStop={handleStop}
              busy={isBusy}
            />
          </div>
        </>
      )}
    </div>
  );
}
