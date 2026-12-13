import {
  APICallError,
  MessageConversionError,
  convertToModelMessages,
  createUIMessageStreamResponse,
  isReasoningUIPart,
  isTextUIPart,
  isToolUIPart,
  safeValidateUIMessages,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type InferUITools,
  type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getTransactions } from "@/actions/transactions.actions";
import { getActiveAiProfile, getAiProfiles } from "@/config/ai";
import { CLAUDE_CODE_TOOL_PREFIX } from "@/lib/ai/claude-code/options";
import { resolveModel } from "@/lib/ai/provider";
import {
  CLAUDE_CODE_ERROR_STATUS,
  classifyClaudeCodeError,
  classifyProviderError,
  unwrapProviderError,
} from "@/lib/ai/provider-errors";
import { buildSystemPrompt, type DataCoverage } from "@/lib/ai/system-prompt";
import { dropEmptyAssistantShells } from "@/lib/ai/tool-steps";
import { financeTools } from "@/lib/ai/tools";

// The `claude-code` provider spawns the local Claude CLI (Node child process).
// Keep maxDuration at 60 s: higher values are rejected at deploy time on
// Vercel plans without the extended limit (main deploys with 60).
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * The app's concrete `UIMessage` type, parameterized with `financeTools`'
 * real input/output types via `InferUITools`. Needed so `safeValidateUIMessages`
 * and `convertToModelMessages` — both generic over `UI_MESSAGE extends
 * UIMessage` — validate/convert tool parts against the tools' actual typed
 * schemas rather than the library's default `UITools` (`Record<string,
 * unknown>`), which is too loose to satisfy the `tools` option's type and
 * would fail to catch a tool part whose `input`/`output` shape doesn't match
 * what `financeTools` actually declares.
 */
type ChatUIMessage = UIMessage<
  unknown,
  never,
  InferUITools<typeof financeTools>
>;

// ---------------------------------------------------------------------------
// Request validation
// ---------------------------------------------------------------------------

const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 4000;
// Lowered from 12: the client's active provider is Gemini's free tier (5
// requests/minute — see `resolveModel`/`AiProfile`), and every tool-call step
// here is a separate request to Google. 12 steps, each of which could
// exhaust its (now disabled, see `maxRetries` below) retry budget, could
// burn most or all of a minute's quota answering a single question. 5 still
// gives room for ~2 tool calls plus a final composition step — the
// `prepareStep` override below forces that last step to answer instead of
// calling another tool, so the budget is spent on real evidence rather than
// on a would-be call that gets cut off mid-flight. Per the grounding rules
// in the system prompt, an exhausted budget must still be reported honestly
// rather than papered over with estimates.
const MAX_TOOL_STEPS = 5;
const MAX_HISTORY_PAIRS = 10;
// Raised from 100KB: the client now sends full UIMessages, and the most
// recent `RECENT_ASSISTANT_MESSAGES_WITH_TOOLS` (see components/assistant/history-limits.ts)
// assistant turns carry their tool parts verbatim — `input`, `output`
// (which for `search_transactions`/`get_largest_expenses` can be dozens of
// transaction rows), and `callProviderMetadata`. That's real payload that
// didn't exist when the body was just flattened `{role, content}` text, so
// the old 100KB ceiling would reject ordinary multi-turn conversations, not
// just abuse. 150KB keeps this a defense against pathological/abusive
// bodies rather than a limit that a normal follow-up question can trip.
const MAX_BODY_BYTES = 150 * 1024; // 150KB

/**
 * Message-shape validation now delegates to the AI SDK's own
 * `safeValidateUIMessages` (see below, in `POST`) rather than a hand-rolled
 * zod schema — the client sends full `UIMessage[]` (parts, tool calls,
 * `callProviderMetadata`, etc.) so we want the SDK's actual `uiMessagesSchema`,
 * not a shape we'd have to keep re-deriving by hand. `profileId` isn't part
 * of the UIMessage wire shape at all (see `route.ts`'s block comment further
 * down), so it keeps its own small, standalone schema.
 */
const profileIdSchema = z.object({
  // Optional per-conversation override, letting the UI switch AI profiles
  // without writing to banking.config.json (which would change every other
  // conversation/tab too). Validated below against the actual saved
  // profiles — an unknown id is rejected as invalid_request, not silently
  // ignored. `z.object` silently strips unrecognized keys (like the
  // sibling `messages` field) rather than erroring on them, so this schema
  // can safely run against the same raw body `safeValidateUIMessages` also
  // reads from.
  profileId: z.string().trim().min(1).optional(),
});

// ---------------------------------------------------------------------------
// Local rate limiting
//
// A simple in-memory sliding-window limiter, independent of any rate limit
// the upstream AI provider itself may impose (see the `rate_limit` code
// returned from the outer catch below for that case). This one exists to
// protect the local dev/production server from being hammered with request
// volume regardless of provider — e.g. a buggy client retry loop — before a
// single token is ever sent upstream.
//
// In-memory only: resets on server restart and is per-process (fine for
// this app's single-instance, local-first deployment model; would need a
// shared store — Redis, etc. — behind a multi-instance deployment).
// ---------------------------------------------------------------------------

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

/** Request timestamps (ms since epoch) per client key, most recent last. */
const requestTimestamps = new Map<string, number[]>();

/** Best-effort client key: the first hop of X-Forwarded-For, else a constant. */
function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const firstHop = forwardedFor?.split(",")[0]?.trim();
  return firstHop || "local";
}

/**
 * Records a request for `key`, reports whether it exceeds
 * `RATE_LIMIT_MAX_REQUESTS` within the trailing `RATE_LIMIT_WINDOW_MS`, and
 * how many seconds until a retry can succeed.
 */
function checkRateLimit(key: string): { limited: boolean; retryAfter: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (requestTimestamps.get(key) ?? []).filter(
    (t) => t > windowStart
  );
  recent.push(now);
  requestTimestamps.set(key, recent);
  const limited = recent.length > RATE_LIMIT_MAX_REQUESTS;
  // The window frees a slot when the oldest counted request ages out. That is
  // the earliest moment a retry can succeed, so it is what the client's
  // countdown shows (`retryAfterSeconds`, same field the provider path uses).
  const oldest = recent[recent.length - RATE_LIMIT_MAX_REQUESTS - 1];
  const retryAfter =
    limited && oldest !== undefined
      ? Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000))
      : 0;
  return { limited, retryAfter };
}

/**
 * Concatenates every `text` part of a UI message into a single string — the
 * equivalent of the old flat `{role, content}` shape's `content` field, now
 * that message text lives in `parts` alongside tool parts.
 */
function extractMessageText(message: ChatUIMessage): string {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("");
}

/**
 * Keeps only the most recent `pairs` user/assistant turns so the model isn't
 * sent an unbounded conversation history — then guarantees the result starts
 * with a `user` message (or is empty), because `slice(-pairs * 2)` alone
 * cannot make that promise.
 *
 * Why the outgoing array's length is structurally ODD, not even: by the time
 * this runs, the newest user message — the question this very request is
 * answering — has already been appended to history (see `useChat`/
 * `assistant/page.tsx`). It has no assistant reply yet. So a history of N
 * answered turns plus that one in-flight question is `2N + 1` messages long,
 * not `2N`. `slice(-pairs * 2)` takes an EVEN-sized window off the end of an
 * ODD-length array, which forces the boundary to fall one message off from
 * every user/assistant pair — and on a history long enough to be trimmed at
 * all, that boundary lands on an assistant message just as often as a user
 * one. A trimmed array starting with `role: "assistant"` converts (via
 * `convertToModelMessages`) into a `ModelMessage[]` whose first entry has
 * `role: "assistant"`, which Gemini's API rejects outright as an invalid
 * first turn — a trimming bug that then surfaces as an opaque 500
 * `provider_error`, indistinguishable from an actual provider outage.
 *
 * The fix: after the length-based slice, drop leading messages until the
 * first one is `role: "user"` (or nothing is left). This never touches the
 * *end* of the array, so the in-flight user message — the actual question
 * being asked — is never at risk of being dropped; only stale history at the
 * front can be. In the overwhelmingly common case this drops exactly one
 * orphaned assistant message, costing half a pair of budget — losing one
 * turn of old context is strictly better than a hard 500. `pairs` (see
 * `MAX_HISTORY_PAIRS`) is therefore a ceiling on "roughly `pairs` exchanges",
 * not an exact guarantee.
 *
 * This counts *input* UIMessages, not the ModelMessages `convertToModelMessages`
 * later expands them into — one assistant UIMessage with several tool parts
 * becomes one `assistant` ModelMessage plus one `tool` ModelMessage per tool
 * call once converted. But on the wire, before conversion, the client still
 * sends exactly one UIMessage per user turn and one per assistant turn (see
 * `assistant/page.tsx`'s `buildOutgoingMessages`), so counting UIMessages
 * (rather than the later, expanded ModelMessages) is still the right unit to
 * trim.
 */
function trimToRecentPairs(
  messages: readonly ChatUIMessage[],
  pairs: number
): ChatUIMessage[] {
  const sliced = messages.slice(-pairs * 2);
  let firstUserIndex = 0;
  while (
    firstUserIndex < sliced.length &&
    sliced[firstUserIndex].role !== "user"
  ) {
    firstUserIndex++;
  }
  return sliced.slice(firstUserIndex);
}

// ---------------------------------------------------------------------------
// Stop (abort) support
//
// The client's Stop button aborts the in-flight fetch, which fires
// `request.signal`. It is passed to `streamText` as `abortSignal` so the
// provider call is cancelled too. An abort is a normal user action, not a
// failure: it is never mapped to a provider error and never logged as one.
//
// What a stopped answer looks like on the NEXT request: the client keeps the
// partial assistant message verbatim. It can only contain `text` (possibly
// `state: "streaming"`), `reasoning`, `step-start`, and tool parts, in any
// tool state, so the part allowlist below needs no change for it. The one
// shape that would be rejected is an assistant message with NO usable
// content (Stop pressed before the first token: `parts: []`, only
// `step-start`, or only an unfinished tool call): `uiMessagesSchema` requires
// at least one part, and an empty assistant turn is meaningless to a
// provider. `dropEmptyAssistantShells` removes those before validation
// instead of failing the follow-up with a 400 (see `dropEmptyAssistantShells`
// in `@/lib/ai/tool-steps`, a pure helper so it can be unit-checked).
// ---------------------------------------------------------------------------

/** True for an error produced by aborting (client closed / pressed Stop). */
function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = (error as { name?: unknown }).name;
  if (name === "AbortError" || name === "ResponseAborted") return true;
  const cause = (error as { cause?: unknown }).cause;
  return cause !== undefined && cause !== error && isAbortError(cause);
}

// ---------------------------------------------------------------------------
// Error classification
// ---------------------------------------------------------------------------

/**
 * Detects a connection-refused error, which for the Ollama provider means
 * the local server isn't running at the configured base URL.
 */
function isConnectionRefused(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const cause = (error as { cause?: unknown }).cause;
  const causeCode =
    cause && typeof cause === "object" && "code" in cause
      ? (cause as { code?: unknown }).code
      : undefined;
  return (
    causeCode === "ECONNREFUSED" ||
    /ECONNREFUSED|fetch failed/i.test(error.message)
  );
}

/**
 * Reads from `stream` until it has seen something beyond the initial
 * lifecycle markers (`"start"`, `"start-step"`) or the stream ends,
 * buffering everything read so far.
 *
 * `streamText` emits those markers eagerly, before the underlying HTTP call
 * to the provider has actually succeeded. When tools/multi-step are in
 * play (as here), a failed provider call — auth error, rate limit,
 * connection refused, exhausted retries — does *not* throw from the
 * reader; it arrives as a normal, non-throwing `{ type: "error", error }`
 * chunk. Peeking past the lifecycle markers and explicitly re-throwing that
 * chunk's `error` lets a genuinely failed request surface as a real
 * exception (caught by the route's try/catch and mapped to a proper HTTP
 * status) instead of silently becoming a 200 response whose body just
 * happens to contain an error part.
 *
 * If the stream is healthy, returns a new stream that replays the buffered
 * chunk(s) followed by the remainder of the original stream, so no content
 * is lost. Errors that occur *after* this point — once the response has
 * already been committed as a 200 — are inherently embedded in the UI
 * message stream by `toUIMessageStream`, since the HTTP status can no
 * longer change at that point.
 */
// Lifecycle markers emitted before the model actually produces content (or
// fails). Neither implies the underlying provider request succeeded, so
// peeking must skip past both before it can trust the stream is healthy.
const BENIGN_LEADING_CHUNK_TYPES = new Set(["start", "start-step"]);

async function peekThenResume<T extends { type: string; error?: unknown }>(
  source: ReadableStream<T>
): Promise<ReadableStream<T>> {
  const reader = source.getReader();
  const buffered: T[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffered.push(value);
    if (value.type === "error") {
      throw value.error;
    }
    if (!BENIGN_LEADING_CHUNK_TYPES.has(value.type)) {
      break;
    }
  }

  // Pull-based so a client abort (the response body is cancelled) is
  // forwarded to the source instead of leaving a read loop running.
  let replayed = 0;
  return new ReadableStream<T>({
    async pull(controller) {
      if (replayed < buffered.length) {
        controller.enqueue(buffered[replayed++]);
        return;
      }
      try {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        controller.enqueue(value);
      } catch (err) {
        controller.error(err);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason).catch(() => {});
    },
  });
}

// ---------------------------------------------------------------------------
// Grounding gate: require a tool call before the model may answer a data
// question (Fix B1)
//
// AI SDK v7's `streamText` accepts a `prepareStep` callback — see
// `PrepareStepFunction`/`PrepareStepResult` in `node_modules/ai/dist/index.d.ts`
// — that can override `toolChoice` (among other things) per step, where
// `stepNumber` is 0-indexed (the SDK's internal loop passes
// `stepNumber: recordedSteps.length`). `ToolChoice<TOOLS>` includes the
// literal `"required"`, which forces the model to call *some* tool that step
// without pinning it to a specific one, so the model still picks whichever
// tool fits per the system prompt's guidance.
//
// We force `toolChoice: "required"` ONLY on step 0. Forcing it on every step
// would be a trap: the model would be told "you must call a tool" again
// after it already has the facts it needs, and — since `stopWhen` still
// eventually cuts it off — it would either loop until the step budget is
// exhausted or be forced to call a pointless extra tool instead of ever
// emitting final text. Restricting the requirement to the first step
// guarantees at least one real tool call grounds the answer, while every
// later step falls back to `undefined` (which inherits the outer, unset
// `toolChoice`, i.e. the SDK default `"auto"`), letting the model compose
// its final response freely once it has data.
//
// Whether step 0 requires a tool depends on a conservative, cheap heuristic:
// bias toward requiring a tool whenever it's plausible the user is asking
// about their own financial data, since a needless lookup is harmless but a
// fabricated number is not. Only a small, explicit allowlist of
// conversational/non-data turns is exempted so they stay natural instead of
// triggering a spurious database query.
// ---------------------------------------------------------------------------

/** Short conversational openers/closers that never concern the user's data. */
const GREETING_OR_ACK_RE =
  /^(hi|hello|hey|hallo|servus|moin|thanks?( you)?( very much)?|thank you( very much)?|many thanks|danke( dir| schön| sehr)?|dankeschön|ok|okay|cool|great|nice|good|got it|alles klar|verstanden|bye|goodbye|tschüss|sorry|sry|no worries)[!.,\s]*$/i;

/**
 * Questions about the assistant itself rather than the user's data.
 *
 * Anchored to match the ENTIRE trimmed message (not just a substring), with
 * an optional trailing "?". Previously this used a shared `\b(...)\b` group
 * around alternatives that also embedded their own `\??$`; at end-of-string
 * after a literal "?", the preceding character is non-word, so the trailing
 * `\b` failed to match, and JS regex engines do not backtrack into an
 * already-satisfied earlier alternative to drop the "?" — so "what are
 * you?", "help?", and "can you help me?" (with the "?") were silently NOT
 * exempted, forcing a pointless tool call on a pure capability question.
 * Anchoring the whole alternation with `^...\??$` fixes that and also
 * avoids the previous false positive where these phrases matched as a bare
 * substring inside an unrelated, longer data question (e.g. "who are you
 * sending money to?"). Also fixes a typo: "was kannst du( du)?" duplicated
 * "du" instead of allowing the same optional trailing "?" as every other
 * phrase here.
 */
const CAPABILITY_QUESTION_RE =
  /^(what can you do|what do you do|who are you|what are you|can you help( me)?|help|wer bist du|was kannst du|was bist du)\??$/i;

/**
 * A generic "define/explain this concept" question (e.g. "what is a savings
 * rate?", "explain compound interest"). Educational and answerable from
 * general knowledge — UNLESS it also references the user's own data (see
 * `PERSONAL_REFERENCE_RE`), e.g. "what's my savings rate?" is a data
 * question, not a definition request.
 */
const CONCEPTUAL_QUESTION_RE =
  /^(what('?s| is)\b|explain\b|define\b|how (does|do|is)\b)/i;

/** A first- or second-person possessive/subject reference to the user's own finances. */
const PERSONAL_REFERENCE_RE =
  /\b(my|mine|i'?ve|i have|i spent|i earned|i paid|did i|am i|ich|mein\w*|habe ich)\b/i;

/**
 * Conservative, cheap heuristic for "does this turn plausibly concern the
 * user's own financial data?" Used only to decide whether step 0 of the
 * agent loop must call a tool — see the block comment above. Defaults to
 * `true` (require a tool) whenever the message isn't a recognized
 * conversational or purely-conceptual turn.
 */
function isLikelyDataQuestion(latestUserText: string): boolean {
  const trimmed = latestUserText.trim();
  if (trimmed.length === 0) {
    return false;
  }
  if (
    GREETING_OR_ACK_RE.test(trimmed) ||
    CAPABILITY_QUESTION_RE.test(trimmed)
  ) {
    return false;
  }
  if (
    CONCEPTUAL_QUESTION_RE.test(trimmed) &&
    !PERSONAL_REFERENCE_RE.test(trimmed)
  ) {
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Grounding gate for Claude Code
//
// Claude Code runs its own agent loop, so `toolChoice: "required"` cannot be
// forced. Instead the stream itself is checked: for a data question (same
// `isLikelyDataQuestion` heuristic as above) the answer is only released to
// the client once this run has produced at least one finance tool RESULT.
// Earlier tool results sitting in the chat history do not count, because
// every attempt is a fresh run of the CLI and only parts of that run are
// inspected. Text before the first result is held back, not shown.
//
// If a run ends without any tool result, it is discarded and re-run once with
// a reminder (the same effect as the forced first-step tool call of the other
// providers). If the retry again has no tool result, the text is replaced
// with a plain "could not look this up" message instead of an ungrounded
// answer. Greetings and conceptual questions skip all of this.
//
// Limit: this proves that a lookup happened in this turn, not that every
// figure in the answer comes from it; that remains the job of the system
// prompt's grounding rules, as for the other providers.
// ---------------------------------------------------------------------------

const CLAUDE_CODE_RETRY_REMINDER =
  "\n\nReminder for this question: it concerns the user's own banking data. Call at least one finance lookup tool first and answer only from its results. Do not answer from memory or from earlier messages.";

const CLAUDE_CODE_UNGROUNDED_ANSWER =
  "I could not look this up in your data just now, so I will not guess. Please ask again.";

/** A finished finance tool result in a Claude Code stream part. */
function isFinanceToolResult(part: {
  type: string;
  toolName?: unknown;
}): boolean {
  return (
    part.type === "tool-result" &&
    typeof part.toolName === "string" &&
    (part.toolName.startsWith(CLAUDE_CODE_TOOL_PREFIX) ||
      part.toolName in financeTools)
  );
}

/**
 * Forwards `start(attempt)` streams, holding every part back until the first
 * finance tool result (or error) of the attempt, then passes everything
 * through live. Text held back at that point is dropped, never released. An attempt that ends without one is dropped; after `maxAttempts`
 * the last attempt is released with its text replaced by `fallbackText`.
 */
function requireToolResult<T extends { type: string }>(
  start: (attempt: number) => ReadableStream<T>,
  maxAttempts: number,
  fallbackText: string
): ReadableStream<T> {
  let active: ReadableStreamDefaultReader<T> | undefined;
  return new ReadableStream<T>({
    async start(controller) {
      try {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const lastAttempt = attempt === maxAttempts - 1;
          const reader = start(attempt).getReader();
          active = reader;
          const held: T[] = [];
          let released = false;
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              break;
            }
            if (released) {
              controller.enqueue(value);
              continue;
            }
            held.push(value);
            if (
              isFinanceToolResult(
                value as { type: string; toolName?: unknown }
              ) ||
              value.type === "error"
            ) {
              released = true;
              // Text emitted before the first lookup result (or before an
              // error) cannot be grounded by it, so it never reaches the
              // client; tool calls and other non-text parts are kept.
              held
                .filter((part) => !part.type.startsWith("text-"))
                .forEach((part) => controller.enqueue(part));
              held.length = 0;
            }
          }
          if (released) {
            controller.close();
            return;
          }
          if (lastAttempt) {
            let replaced = false;
            for (const part of held) {
              if (part.type === "text-delta") {
                if (!replaced) {
                  replaced = true;
                  controller.enqueue({ ...part, text: fallbackText } as T);
                }
                continue;
              }
              controller.enqueue(part);
            }
            controller.close();
            return;
          }
          // No tool result: drop this attempt's parts and run again.
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    async cancel(reason) {
      await active?.cancel(reason).catch(() => {});
    },
  });
}

// ---------------------------------------------------------------------------
// Data coverage (Fix B4-e): the earliest/latest transaction date, injected
// into the system prompt so the model can tell whether a time-based question
// is even answerable instead of silently assuming data exists. Computed here
// (route.ts already has DB access via the existing `getTransactions` action)
// rather than inside the prompt module, per the task's guidance — keeps
// `buildSystemPrompt` synchronous and free of DB imports.
// ---------------------------------------------------------------------------

async function getDataCoverage(): Promise<DataCoverage> {
  const transactions = await getTransactions();
  if (transactions.length === 0) {
    return { earliestDate: null, latestDate: null };
  }
  // `getTransactions()` returns transactions sorted most-recent-first.
  return {
    earliestDate: transactions[transactions.length - 1].bookingDate,
    latestDate: transactions[0].bookingDate,
  };
}

export async function POST(request: Request): Promise<Response> {
  const profiles = getAiProfiles();

  if (profiles.length === 0) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const rateLimit = checkRateLimit(getClientKey(request));
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: "rate_limit_local", retryAfterSeconds: rateLimit.retryAfter },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfter) },
      }
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // `profileId` is validated independently of `messages` (see
  // `profileIdSchema`'s doc comment) — it isn't part of the UIMessage wire
  // shape, and z.object silently drops the sibling `messages` key rather
  // than erroring on it.
  const profileParsed = profileIdSchema.safeParse(rawBody);
  if (!profileParsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // `safeValidateUIMessages` is the AI SDK's own, complete validator for the
  // `UIMessage[]` shape — tool parts, `callProviderMetadata`, states, etc.
  // included. It's strictly more thorough than a hand-rolled zod schema
  // could stay in sync with across SDK versions. `messages == null` (missing
  // field, non-object body, etc.) is itself a validation failure inside the
  // function, so no separate existence check is needed here. A rejected,
  // old-style flat `{role, content}` body — or any other malformed shape —
  // falls into this same `success: false` branch.
  const rawMessages =
    typeof rawBody === "object" && rawBody !== null
      ? (rawBody as { messages?: unknown }).messages
      : undefined;
  const validated = await safeValidateUIMessages<ChatUIMessage>({
    messages: dropEmptyAssistantShells(rawMessages),
    tools: financeTools,
  });
  if (!validated.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // The SDK's `uiMessagesSchema` (used by `safeValidateUIMessages` above)
  // permits `role: "system"` in the wire shape, but the OLD hand-rolled
  // schema this replaced (`role: z.enum(["user", "assistant"])`) never did —
  // a client should never be able to inject a system-role message into the
  // conversation. This is NOT a prompt-injection hole even without this
  // guard: `streamText` refuses to forward a `system` `ModelMessage`
  // (`allowSystemInMessages` defaults to `false`), so forged content never
  // reaches the model. But that refusal throws `InvalidPromptError`, which
  // isn't a `MessageConversionError` and isn't caught below, so it would
  // fall through to the generic provider-error catch and misreport a
  // malformed *request* as a 500 provider failure. Rejecting here, before
  // conversion, restores the old schema's guarantee and reports the correct
  // 400. Reject rather than silently strip: a client sending a system
  // message is malformed, and silently accepting a request while discarding
  // part of it is worse than a clear error.
  if (validated.data.some((m) => m.role === "system")) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // This app defines no approval-gated tools (see `financeTools`), so a tool
  // part in `approval-requested` or `approval-responded` state can never
  // arise from normal server-driven streaming — the only way to produce one
  // is a hand-crafted request. Both states are also a genuine validation
  // gap: `safeValidateUIMessages` only checks a tool part's `input` against
  // the tool's zod schema for `input-available`/`output-available` states,
  // so a malformed input (e.g. `{limit: "not-a-number"}`) sails through
  // unvalidated in these two states. `ignoreIncompleteToolCalls` (passed to
  // `convertToModelMessages` below) only filters `input-streaming` and
  // `input-available` — not these — so without this guard an
  // `approval-requested` part converts into an assistant tool-call with no
  // matching tool-result, and its unvalidated input gets forwarded toward
  // the model. Reject outright as malformed; `output-available`,
  // `output-error`, and `output-denied` are untouched and continue to
  // convert normally.
  const hasUnsupportedToolApprovalState = validated.data.some((m) =>
    m.parts.some(
      (part) =>
        isToolUIPart(part) &&
        (part.state === "approval-requested" ||
          part.state === "approval-responded")
    )
  );
  if (hasUnsupportedToolApprovalState) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // Part-type allowlist. `safeValidateUIMessages`'s `uiMessagesSchema` types
  // a `file`/`reasoning-file` part's `url` as a bare `z.string()` — no
  // `.url()` refinement — so a schema-valid part like `{ type: "file", url:
  // "not a URL" }` sails through validation. `convertToModelMessages` then
  // unconditionally does `new URL(part.url)` for both part types (see
  // `isFileUIPart`/`isReasoningFileUIPart` branches in
  // `node_modules/ai/dist/index.js`), with no try/catch around it. An
  // invalid URL string throws a native `TypeError`, which is not a
  // `MessageConversionError` — so it escapes the conversion catch below the
  // same way the forged `role:"system"` and approval-state cases above did,
  // and gets misreported as a 500 `provider_error` for what is actually a
  // malformed request. This is the third distinct "schema-valid part that
  // still isn't safe to convert" gap found in this converter, so rather
  // than adding another named exception to a denylist, this allowlists the
  // exact part shapes this app's own client can legitimately produce and
  // rejects everything else.
  //
  // Established from `buildOutgoingMessages` in `assistant/page.tsx`: every
  // user message is stripped to text-only before it's ever sent, and the
  // two most recent assistant turns keep every part `useChat` assembled
  // from the server's own stream verbatim. Given this app's tool-calling
  // flow — typed, non-`providerExecuted` finance tools, no citation/source
  // tools, no custom UI data parts, no file-generating tools — that stream
  // (see `toUIMessageStream`'s output, consumed client-side by
  // `processUIMessageStream`) can only ever produce `text`, `reasoning`
  // (Gemini 3's "thinking" content), `step-start`, and tool parts
  // (`isToolUIPart` covers both the static `tool-<name>` parts this app's
  // tools produce and `dynamic-tool`, for robustness). `file`,
  // `reasoning-file`, `source-url`, `source-document`, `custom`, and
  // `data-*` parts are never legitimately sent by this client and are
  // rejected outright — a hand-crafted request is the only way to produce
  // one.
  const hasDisallowedPart = validated.data.some((m) =>
    m.parts.some(
      (part) =>
        !(
          isTextUIPart(part) ||
          isReasoningUIPart(part) ||
          part.type === "step-start" ||
          isToolUIPart(part)
        )
    )
  );
  if (hasDisallowedPart) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  if (validated.data.length > MAX_MESSAGES) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // Equivalent of the old `chatMessageSchema`'s `.max(MAX_MESSAGE_LENGTH)` on
  // flat `content`, now applied to each message's concatenated text parts —
  // tool parts (input/output) are deliberately NOT counted here, they have
  // their own, much larger, expected size (see `MAX_BODY_BYTES`'s comment).
  const hasOversizedMessage = validated.data.some(
    (m) => extractMessageText(m).length > MAX_MESSAGE_LENGTH
  );
  if (hasOversizedMessage) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const messages = trimToRecentPairs(validated.data, MAX_HISTORY_PAIRS);

  // `trimToRecentPairs`'s leading-`user` guard (see its doc comment) can
  // legitimately reduce an all-assistant or empty input to `[]` — it has no
  // question left to drop leading messages from. Nothing downstream checked
  // that, so `streamText` would run with no user turn at all: either an
  // empty `messages` array or, for a history that has a user message
  // earlier but happens to end on an assistant one, a `ModelMessage[]` with
  // no current question at its end. Provider behavior for that input is not
  // part of this route's request-validation contract (some providers error,
  // some answer from the system prompt alone), so a client-caused shape
  // like this must be rejected as `400 invalid_request` here rather than
  // reaching `streamText` and surfacing as an unpredictable/opaque failure.
  //
  // Require ENDS WITH `user`, not merely CONTAINS one: this request exists
  // to answer one specific, current question, not to process a transcript
  // in the abstract. `useChat` always appends the in-flight user message as
  // the last element before firing the request (see `trimToRecentPairs`'s
  // doc comment on why the array is structurally odd-length), and
  // `isLikelyDataQuestion` below reads "the latest user message" on exactly
  // that assumption — a history that contains a user message somewhere in
  // the middle but ends on an assistant turn has no current question for
  // that heuristic (or the model) to answer, e.g. a hand-crafted body or a
  // client bug that failed to append the new turn. A single first-turn user
  // message trivially satisfies "non-empty and ends with user" and is
  // unaffected.
  const hasCurrentUserQuestion =
    messages.length > 0 && messages[messages.length - 1].role === "user";
  if (!hasCurrentUserQuestion) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const { profileId } = profileParsed.data;
  const profile = profileId
    ? profiles.find((p) => p.id === profileId)
    : getActiveAiProfile();

  if (!profile) {
    return NextResponse.json(
      { error: profileId ? "invalid_request" : "not_configured" },
      { status: profileId ? 400 : 503 }
    );
  }

  const latestUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === "user");
  const requireToolOnFirstStep = latestUserMessage
    ? isLikelyDataQuestion(extractMessageText(latestUserMessage))
    : false;

  // Claude Code runs its own agent loop and executes the finance tools through
  // an in-process MCP server (see `buildClaudeCodeSettings`), so the AI SDK's
  // `toolChoice` / step-count controls below have no effect there.
  const isClaudeCode = profile.provider === "claude-code";

  try {
    const model = resolveModel(profile);
    const coverage = await getDataCoverage();

    // `convertToModelMessages` is the SDK's bridge from `UIMessage[]` (what
    // the client sends and what `streamText` no longer accepts directly) to
    // `ModelMessage[]` (what it does accept). It throws `MessageConversionError`
    // for a shape it can't convert (e.g. an incomplete tool call left in a
    // state it doesn't know how to translate) — that reflects a malformed
    // *request*, not a provider/server failure, so it's caught here and
    // reported as 400 rather than falling through to the provider-error
    // catch below, which would misreport it as a 500.
    let modelMessages: Awaited<ReturnType<typeof convertToModelMessages>>;
    try {
      modelMessages = await convertToModelMessages(messages, {
        tools: financeTools,
        ignoreIncompleteToolCalls: true,
      });
    } catch (conversionError) {
      if (MessageConversionError.isInstance(conversionError)) {
        return NextResponse.json({ error: "invalid_request" }, { status: 400 });
      }
      throw conversionError;
    }

    const runStream = (systemSuffix = "") =>
      streamText({
        model,
        system: buildSystemPrompt(coverage) + systemSuffix,
        messages: modelMessages,
        tools: financeTools,
        stopWhen: isClaudeCode ? undefined : stepCountIs(MAX_TOOL_STEPS),
        // Cancels the provider call when the client aborts (Stop button).
        abortSignal: request.signal,
        // Google's free tier allows only 5 requests/minute, and the SDK's
        // default `maxRetries: 2` backs off just 2s then 4s — nowhere near
        // Google's actual ~17s+ post-429 cooldown (see
        // `classifyProviderError`'s `retryAfterSeconds` parsing). Retrying
        // there only burns two more requests of an already-exhausted budget
        // before failing anyway, which is strictly worse than failing once,
        // fast, and telling the user how long to actually wait. Other
        // providers keep the SDK default: they don't share this free-tier
        // constraint, and their own transient failures (e.g. a brief network
        // blip) are genuinely worth one retry.
        maxRetries: profile.provider === "google" ? 0 : undefined,
        // Lowered from 0.3: this is a factual assistant that reports numbers
        // out of tool results, not a creative writer — less sampling variance
        // reduces the odds of the model drifting into confident-sounding but
        // ungrounded phrasing around a number. Not 0: a small amount of
        // temperature keeps phrasing natural and avoids the occasional
        // degenerate/repetitive output some providers exhibit at strict
        // greedy decoding, and grounding here is enforced structurally (B1/B4)
        // rather than by temperature alone.
        temperature: 0.1,
        // See the grounding-gate block comment above `isLikelyDataQuestion`:
        // require a tool call on step 0 only when the turn plausibly concerns
        // the user's data, then hand control back to the default "auto" so
        // the model can compose its final answer once it has facts in hand.
        //
        // On the LAST allowed step, force `toolChoice: "none"` instead: with
        // `MAX_TOOL_STEPS` now lowered to 5 (see that constant's doc comment),
        // letting the model attempt one more tool call there would just have
        // `stopWhen` cut the run off mid-tool-call — spending this request's
        // final step on a call whose result the model never gets to see or
        // compose an answer from. Forbidding tools on that step guarantees the
        // budget's last step is always spent producing an actual answer
        // (honest about any gaps, per the system prompt's grounding rules)
        // instead of ending on a dangling, wasted call.
        prepareStep: isClaudeCode
          ? undefined
          : ({ stepNumber }) => {
              if (stepNumber === 0 && requireToolOnFirstStep) {
                return { toolChoice: "required" as const };
              }
              if (stepNumber === MAX_TOOL_STEPS - 1) {
                return { toolChoice: "none" as const };
              }
              return undefined;
            },
        // Dedicated hook for logging tool execution outcomes (Fix B3): unlike
        // `streamText`'s own `onError` below (which only fires for top-level
        // stream errors — a failed provider call — never for an individual
        // tool's `execute` throwing), `onToolExecutionEnd` fires for every
        // tool call, success or failure, and is the SDK's documented
        // mechanism for exactly this. A concise, tool-scoped log line here is
        // the only piece actually missing: the SDK already turns a thrown
        // tool error into an explicit `tool-result` with `errorMode: "text"`
        // that's fed back to the model on the next step (see
        // `createToolModelOutput`/the `"tool-error"` case in
        // `node_modules/ai/dist/index.js`), so the model already sees the
        // failure and can report it honestly per the system prompt's Hard
        // Rules — no code change was needed for that part, only for surfacing
        // it in the server logs. No secrets are logged: only the tool name
        // and the error's `message`.
        onToolExecutionEnd: (event) => {
          if (event.toolOutput.type === "tool-error") {
            const message =
              event.toolOutput.error instanceof Error
                ? event.toolOutput.error.message
                : "unknown tool error";
            console.error(
              `Tool execution failed (${event.toolOutput.toolName}):`,
              message
            );
          }
        },
        // Errors are handled explicitly via `peekThenResume` / the outer
        // try/catch and the `toUIMessageStream` `onError` below. Suppress the
        // SDK's own default `console.error` (which dumps full stack traces
        // and request bodies) to avoid duplicate, noisier server logs. This
        // only affects top-level stream errors (e.g. a failed provider call)
        // — it never receives tool execution errors (see `onToolExecutionEnd`
        // above), so it does not regress B3.
        onError: () => {},
      });

    // Claude Code: hold the answer to a data question until this run has made
    // a finance lookup (see the grounding gate comment above).
    const sourceStream =
      isClaudeCode && requireToolOnFirstStep
        ? requireToolResult(
            (attempt) =>
              runStream(attempt === 0 ? "" : CLAUDE_CODE_RETRY_REMINDER).stream,
            2,
            CLAUDE_CODE_UNGROUNDED_ANSWER
          )
        : runStream().stream;

    const resumedStream = await peekThenResume(sourceStream);

    const uiStream = toUIMessageStream({
      stream: resumedStream,
      tools: financeTools,
      // Errors reaching this hook occur AFTER the 200 response is already
      // committed (see `peekThenResume`'s doc comment) — the HTTP status
      // can no longer change, so the best this can do is embed a small JSON
      // payload in the stream's error part for the client's
      // `classifyChatError`/`ChatErrorBanner` to parse and render, mirroring
      // the shape returned from the pre-stream catch below.
      onError: (error) => {
        const effective = unwrapProviderError(error);
        // A user-initiated Stop ends the stream; nobody reads this part and
        // it is not a failure, so no log and no error payload.
        if (request.signal.aborted || isAbortError(effective)) {
          return JSON.stringify({ error: "aborted" });
        }
        console.error(
          "Chat stream error (mid-stream):",
          effective instanceof Error ? effective.message : "unknown error"
        );

        if (isClaudeCode) {
          const claudeCodeError = classifyClaudeCodeError(effective);
          if (claudeCodeError) {
            const { code, ...rest } = claudeCodeError;
            return JSON.stringify({ error: code, ...rest });
          }
        }

        const classification = classifyProviderError(
          effective,
          profile.provider
        );
        if (classification) {
          const { code, ...rest } = classification;
          return JSON.stringify({ error: code, ...rest });
        }
        return JSON.stringify({ error: "stream_error" });
      },
    });

    return createUIMessageStreamResponse({ stream: uiStream });
  } catch (error) {
    const effective = unwrapProviderError(error);

    // Stop pressed before the first token: the client is gone, end quietly
    // (no provider-error mapping, no failure log). 499 = client closed.
    if (request.signal.aborted || isAbortError(effective)) {
      return new Response(null, { status: 499 });
    }

    console.error(
      "Chat API error:",
      effective instanceof Error ? effective.message : "unknown error"
    );

    if (isClaudeCode) {
      const claudeCodeError = classifyClaudeCodeError(effective);
      if (claudeCodeError) {
        const { code, ...rest } = claudeCodeError;
        return NextResponse.json(
          { error: code, ...rest },
          { status: CLAUDE_CODE_ERROR_STATUS[code] }
        );
      }
    }

    const classification = classifyProviderError(effective, profile.provider);
    if (classification) {
      const { code, ...rest } = classification;
      const status = code === "rate_limit" ? 429 : 503;
      return NextResponse.json({ error: code, ...rest }, { status });
    }

    if (APICallError.isInstance(effective)) {
      if (effective.statusCode === 401 || effective.statusCode === 403) {
        return NextResponse.json({ error: "auth" }, { status: 401 });
      }
    }

    if (profile.provider === "ollama" && isConnectionRefused(effective)) {
      return NextResponse.json(
        { error: "ollama_unreachable" },
        { status: 502 }
      );
    }

    return NextResponse.json({ error: "provider_error" }, { status: 500 });
  }
}
