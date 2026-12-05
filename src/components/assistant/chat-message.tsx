"use client";

import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { Check, Copy, TriangleAlert } from "lucide-react";

import { parseVisualizationSpec } from "@/lib/ai/visualization";
import { VisualizationRenderer } from "@/components/assistant/visualization-renderer";
import {
  DataTable,
  type ColumnAlign,
} from "@/components/assistant/charts/data-table";
import { StepList } from "@/components/assistant/step-list";
import { ToolEvidencePanel } from "@/components/assistant/tool-evidence-panel";
import {
  collectFirstSeen,
  deriveSteps,
  getPartToolName,
  readMessageMetadata,
  type StepPartLike,
} from "@/lib/ai/tool-steps";

// ---------------------------------------------------------------------------
// Public types
//
// NOTE: `docs/design/ai-assistant-ui.md` §4 specifies a `ToolActivity` shape
// keyed by a fixed table of 6 illustrative tool names (`query_transactions`,
// `calculate_stats`, ...). The actual finance tool barrel
// (`src/lib/ai/tools/index.ts`, built in Phase B) exports 15 differently
// named tools (`get_accounts`, `get_monthly_cash_flow`, ...). `TOOL_LABELS`
// below is built against the real tool names, following the same
// "actual code over stale doc" precedent already flagged in Phase C's
// `visualization.ts` deviation.
// ---------------------------------------------------------------------------

export interface ToolActivity {
  readonly toolCallId: string;
  readonly toolName: string;
  readonly runningLabel: string;
  readonly completeLabel: string;
  readonly errorLabel: string;
  readonly status: "running" | "complete" | "error";
}

/** A completed tool call's raw output, captured so the panel below can
 * render the real data the model actually retrieved. `output` is `unknown`
 * here — see `parse-tool-evidence.ts` for the defensive validation. */
export interface ToolOutput {
  readonly toolCallId: string;
  readonly toolName: string;
  readonly output: unknown;
}

export interface ChatMessageData {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly timestamp: string;
  readonly isStreaming: boolean;
  readonly toolActivities: readonly ToolActivity[];
  readonly toolOutputs: readonly ToolOutput[];
  /** True when the response was cut off by an error before it finished. */
  readonly interrupted?: boolean;
  /** True when the user pressed Stop; the partial answer stays. */
  readonly stopped?: boolean;
  /** Optional: the raw `UIMessage.parts`. When absent, tool parts are rebuilt
   * from `toolActivities` / `toolOutputs`. */
  readonly parts?: readonly StepPartLike[];
  /** Optional: the raw `UIMessage.metadata` (stopped, interrupted, stepSeenAt). */
  readonly metadata?: unknown;
}

// ---------------------------------------------------------------------------
// Tool display-label mapping — present-progressive while running, past
// tense on completion, and an explicit "Could not ..." on error (a silent
// tool failure is exactly when the model would otherwise invent numbers, so
// the error case is spelled out rather than folded into a generic label).
// ---------------------------------------------------------------------------

interface ToolLabels {
  readonly running: string;
  readonly complete: string;
  readonly error: string;
}

const TOOL_LABELS: Record<string, ToolLabels> = {
  search_transactions: {
    running: "Searching your transactions…",
    complete: "Searched your transactions",
    error: "Could not search transactions",
  },
  get_largest_expenses: {
    running: "Finding your largest expenses…",
    complete: "Found your largest expenses",
    error: "Could not find expenses",
  },
  get_accounts: {
    running: "Checking your accounts…",
    complete: "Checked your accounts",
    error: "Could not check accounts",
  },
  get_total_balance: {
    running: "Checking your balances…",
    complete: "Checked your balances",
    error: "Could not check balances",
  },
  get_monthly_cash_flow: {
    running: "Reviewing monthly cash flow…",
    complete: "Reviewed monthly cash flow",
    error: "Could not review cash flow",
  },
  get_category_breakdown: {
    running: "Analyzing categories…",
    complete: "Analyzed categories",
    error: "Could not analyze categories",
  },
  get_budget_split: {
    running: "Splitting needs vs. wants…",
    complete: "Split needs vs. wants",
    error: "Could not split budget",
  },
  get_savings_rate: {
    running: "Calculating your savings rate…",
    complete: "Calculated your savings rate",
    error: "Could not calculate savings rate",
  },
  get_recurring_expenses: {
    running: "Looking at recurring payments…",
    complete: "Found recurring payments",
    error: "Could not find recurring payments",
  },
  get_expense_volatility: {
    running: "Measuring spending volatility…",
    complete: "Measured spending volatility",
    error: "Could not measure volatility",
  },
  get_income_stability: {
    running: "Checking income stability…",
    complete: "Checked income stability",
    error: "Could not check income stability",
  },
  get_emergency_fund: {
    running: "Sizing your emergency fund…",
    complete: "Sized your emergency fund",
    error: "Could not size emergency fund",
  },
  get_balance_prediction: {
    running: "Projecting your future balance…",
    complete: "Projected your future balance",
    error: "Could not project balance",
  },
  compare_periods: {
    running: "Comparing time periods…",
    complete: "Compared time periods",
    error: "Could not compare periods",
  },
  get_spending_patterns: {
    running: "Analyzing spending patterns…",
    complete: "Analyzed spending patterns",
    error: "Could not analyze patterns",
  },
};

const FALLBACK_TOOL_LABELS: ToolLabels = {
  running: "Analyzing your data…",
  complete: "Analysis complete",
  error: "Could not complete analysis",
};

export function getToolLabels(toolName: string): ToolLabels {
  return TOOL_LABELS[toolName] ?? FALLBACK_TOOL_LABELS;
}

// ---------------------------------------------------------------------------
// Content segmentation — split assistant Markdown on fenced ```visualization
// blocks. Text segments render via the markdown-lite renderer; visualization
// segments render the themed chart/stat/table via `VisualizationPlaceholder`
// below (Phase E).
// ---------------------------------------------------------------------------

interface TextSegment {
  readonly type: "text";
  readonly text: string;
}
interface VisualizationSegment {
  readonly type: "visualization";
  readonly raw: string;
}
type ContentSegment = TextSegment | VisualizationSegment;

function splitContent(content: string): ContentSegment[] {
  const regex = /```visualization\s*\n([\s\S]*?)```/g;
  const segments: ContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        text: content.slice(lastIndex, match.index),
      });
    }
    segments.push({ type: "visualization", raw: match[1] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    segments.push({ type: "text", text: content.slice(lastIndex) });
  }
  return segments;
}

// ---------------------------------------------------------------------------
// Markdown-lite renderer — bold, italic, inline code, bullet/numbered lists,
// and tabular-nums currency highlighting. No headings (by design — assistant
// speaks in flowing prose, not document structure).
// ---------------------------------------------------------------------------

const CURRENCY_REGEX = /(-?[\d.,]*\d\s?(?:€|EUR))/g;

function renderCurrency(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  const regex = new RegExp(CURRENCY_REGEX.source, "g");

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    // Money in prose is unsigned; the sentence carries the direction.
    nodes.push(
      <span key={`${keyPrefix}-m${i++}`} className="bk-money">
        {match[0].replace(/^[-\u2212]\s*/, "")}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const regex = /(\*\*(.+?)\*\*)|(`(.+?)`)|(\*(.+?)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        ...renderCurrency(
          text.slice(lastIndex, match.index),
          `${keyPrefix}-t${i++}`
        )
      );
    }
    if (match[1] !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-b${i++}`}>{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      nodes.push(<code key={`${keyPrefix}-c${i++}`}>{match[4]}</code>);
    } else if (match[5] !== undefined) {
      nodes.push(<em key={`${keyPrefix}-i${i++}`}>{match[6]}</em>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    nodes.push(
      ...renderCurrency(text.slice(lastIndex), `${keyPrefix}-t${i++}`)
    );
  }
  return nodes;
}

const BULLET_LINE_RE = /^[-*]\s+(.*)$/;
const NUMBERED_LINE_RE = /^\d+\.\s+(.*)$/;

// ---------------------------------------------------------------------------
// GFM table parsing — detects a contiguous header + `|---|`-style separator
// + body-row block and splits it into cells. A block whose separator row
// doesn't validate as GFM syntax is left alone (falls through to normal
// paragraph rendering, pipes and all) rather than being force-rendered as a
// broken table.
// ---------------------------------------------------------------------------

/** Splits a single `| a | b |` row into trimmed cell strings, honoring `\|` escapes. */
function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) {
    trimmed = trimmed.slice(0, -1);
  }
  const cells: string[] = [];
  let current = "";
  for (let idx = 0; idx < trimmed.length; idx++) {
    const ch = trimmed[idx];
    if (ch === "\\" && trimmed[idx + 1] === "|") {
      current += "|";
      idx++;
      continue;
    }
    if (ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

const TABLE_SEPARATOR_CELL_RE = /^:?-+:?$/;

/**
 * Parses a GFM separator row (e.g. `| :--- | ---: | :---: |`) into a
 * per-column alignment array, or returns `null` if the row isn't valid GFM
 * separator syntax — the caller then treats the candidate block as plain
 * text instead of a table.
 */
function parseTableSeparatorRow(line: string): (ColumnAlign | null)[] | null {
  if (!line.includes("|") && !line.includes("-")) return null;
  const cells = splitTableRow(line);
  if (cells.length === 0) return null;
  const aligns: (ColumnAlign | null)[] = [];
  for (const cell of cells) {
    if (cell === "" || !TABLE_SEPARATOR_CELL_RE.test(cell)) return null;
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    aligns.push(
      left && right ? "center" : right ? "right" : left ? "left" : null
    );
  }
  return aligns;
}

function Caret(): React.JSX.Element {
  return <span className="bk-caret" aria-hidden="true" />;
}

function MarkdownLite({
  text,
  caret = false,
}: {
  text: string;
  caret?: boolean;
}): React.JSX.Element {
  const lines = text.split("\n");
  // Index of the last non-empty line: the streaming caret sits at its end.
  let lastLine = lines.length - 1;
  while (lastLine > 0 && lines[lastLine].trim() === "") lastLine--;
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (trimmed === "") {
      i++;
      continue;
    }

    if (trimmed.includes("|")) {
      const separatorLine = i + 1 < lines.length ? lines[i + 1] : undefined;
      const aligns =
        separatorLine !== undefined
          ? parseTableSeparatorRow(separatorLine)
          : null;
      const headerCells = aligns ? splitTableRow(lines[i]) : null;
      if (
        aligns &&
        headerCells &&
        headerCells.length > 0 &&
        aligns.length === headerCells.length
      ) {
        const bodyRows: string[][] = [];
        let j = i + 2;
        while (
          j < lines.length &&
          lines[j].trim() !== "" &&
          lines[j].includes("|")
        ) {
          bodyRows.push(splitTableRow(lines[j]));
          j++;
        }
        const key = blockKey++;
        blocks.push(
          <div key={`b${key}`} className="bk-msg-block">
            <DataTable
              columns={headerCells.map((cell, ci) => (
                <span key={`h${ci}`}>
                  {renderInline(cell, `b${key}-h${ci}`)}
                </span>
              ))}
              rows={bodyRows.map((row, ri) =>
                headerCells.map((_, ci) => (
                  <span key={`c${ri}-${ci}`}>
                    {renderInline(row[ci] ?? "", `b${key}-r${ri}-${ci}`)}
                  </span>
                ))
              )}
              aligns={aligns}
              rowKeyPrefix={`b${key}`}
            />
          </div>
        );
        i = j;
        continue;
      }
    }

    const bulletMatch = BULLET_LINE_RE.exec(trimmed);
    if (bulletMatch) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = BULLET_LINE_RE.exec(lines[i].trim());
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      const key = blockKey++;
      blocks.push(
        <ul key={`b${key}`}>
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `b${key}-${idx}`)}
              {caret && i > lastLine && idx === items.length - 1 ? (
                <Caret />
              ) : null}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const numberedMatch = NUMBERED_LINE_RE.exec(trimmed);
    if (numberedMatch) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = NUMBERED_LINE_RE.exec(lines[i].trim());
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      const key = blockKey++;
      blocks.push(
        <ol key={`b${key}`}>
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `b${key}-${idx}`)}
              {caret && i > lastLine && idx === items.length - 1 ? (
                <Caret />
              ) : null}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const key = blockKey++;
    blocks.push(
      <p key={`b${key}`}>
        {renderInline(lines[i], `b${key}`)}
        {caret && i === lastLine ? <Caret /> : null}
      </p>
    );
    i++;
  }

  return <>{blocks}</>;
}

// ---------------------------------------------------------------------------
// Inline visualization — parses the fenced ```visualization block's raw JSON
// and hands a valid spec to `VisualizationRenderer`. A spec that fails
// validation renders a muted fallback instead, so a malformed chart spec can
// never crash the message list.
// ---------------------------------------------------------------------------

function VisualizationFallback(): React.JSX.Element {
  return (
    <p className="bk-provenance-note bk-provenance-note--warning bk-msg-block">
      <TriangleAlert aria-hidden="true" />
      <span>Could not render this visualization.</span>
    </p>
  );
}

function VisualizationPlaceholderContent({
  raw,
}: {
  raw: string;
}): React.JSX.Element {
  const spec = parseVisualizationSpec(raw.trim());
  if (!spec) {
    return <VisualizationFallback />;
  }
  return <VisualizationRenderer spec={spec} />;
}

interface VisualizationErrorBoundaryState {
  readonly hasError: boolean;
}

class VisualizationErrorBoundary extends Component<
  { children: ReactNode },
  VisualizationErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): VisualizationErrorBoundaryState {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <VisualizationFallback />;
    }
    return this.props.children;
  }
}

function VisualizationPlaceholder({ raw }: { raw: string }): React.JSX.Element {
  return (
    <VisualizationErrorBoundary>
      <VisualizationPlaceholderContent raw={raw} />
    </VisualizationErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// Small shared bits
// ---------------------------------------------------------------------------

function formatTimestamp(iso: string): string {
  try {
    return format(parseISO(iso), "HH:mm");
  } catch {
    return "";
  }
}

function CopyButton({ content }: { content: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
    } catch {
      // Clipboard API unavailable or permission denied: fail silently.
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className="bk-msg-copy"
        aria-label="Copy answer"
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
      <span className="sr-only" role="status">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}

// ---------------------------------------------------------------------------
// Parts: the page may pass the message `parts` and `metadata` directly; when
// it does not, tool parts are rebuilt from `toolActivities` / `toolOutputs`.
// ---------------------------------------------------------------------------

function rebuildParts(message: ChatMessageData): StepPartLike[] {
  const outputs = new Map(
    message.toolOutputs.map((o) => [o.toolCallId, o.output] as const)
  );
  return message.toolActivities.map((activity) => {
    const base = {
      type: `tool-${activity.toolName}`,
      toolCallId: activity.toolCallId,
    };
    if (activity.status === "complete") {
      return {
        ...base,
        state: "output-available",
        output: outputs.get(activity.toolCallId),
      };
    }
    if (activity.status === "error") return { ...base, state: "output-error" };
    return { ...base, state: "input-available" };
  });
}

function hasRunningStep(parts: readonly StepPartLike[]): boolean {
  return parts.some(
    (p) =>
      getPartToolName(p) !== null &&
      p.state !== "output-available" &&
      p.state !== "output-error" &&
      p.state !== "output-denied"
  );
}

// ---------------------------------------------------------------------------
// Bubbles
// ---------------------------------------------------------------------------

function UserBubble({
  message,
}: {
  message: ChatMessageData;
}): React.JSX.Element {
  const time = formatTimestamp(message.timestamp);
  return (
    <article className="bk-msg bk-msg--user" aria-label={`You, ${time}`}>
      <div className="bk-bubble bk-bubble--user">{message.content}</div>
      <div className="bk-msg-meta">
        <time dateTime={message.timestamp}>{time}</time>
      </div>
    </article>
  );
}

function AssistantBubble({
  message,
}: {
  message: ChatMessageData;
}): React.JSX.Element {
  const metadata = useMemo(
    () => readMessageMetadata(message.metadata),
    [message.metadata]
  );
  const stopped = message.stopped === true || metadata.stopped === true;
  const interrupted = message.interrupted === true || metadata.interrupted;
  const segments = splitContent(message.content);
  const hasText = message.content.trim().length > 0;
  const time = formatTimestamp(message.timestamp);

  const parts = useMemo(
    () => message.parts ?? rebuildParts(message),
    [message]
  );
  const running = message.isStreaming && hasRunningStep(parts);

  // Live step list: first-seen times (for the elapsed seconds) and a 1 s tick
  // while the answer is in progress.
  const [seen, setSeen] = useState<Readonly<Record<string, number>>>({});
  if (message.isStreaming) {
    const next = collectFirstSeen(parts, seen);
    if (next !== seen) setSeen(next);
  }
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!message.isStreaming) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [message.isStreaming]);

  const steps = useMemo(
    () =>
      message.isStreaming && (running || !hasText)
        ? deriveSteps(parts, { ...seen, ...metadata.stepSeenAt }, now)
        : [],
    [message.isStreaming, running, hasText, parts, seen, metadata, now]
  );

  const showEvidence = !running;
  const hasEvidence = parts.some(
    (p) =>
      getPartToolName(p) !== null &&
      (p.state === "output-available" ||
        p.state === "output-error" ||
        p.state === "output-denied")
  );
  const wide =
    steps.length > 0 ||
    (showEvidence && hasEvidence) ||
    segments.some(
      (s) =>
        s.type === "visualization" ||
        (s.type === "text" && /^\s*\|.*\|\s*$/m.test(s.text))
    );
  const showBubble =
    hasText || steps.length > 0 || (showEvidence && hasEvidence);
  // Stop pressed before any text: a minimal bubble instead of a lone meta line.
  const emptyStopped = stopped && !message.isStreaming && !showBubble;

  const label = message.isStreaming
    ? "Assistant is answering"
    : `Assistant, ${time}${interrupted ? ", interrupted" : stopped ? ", stopped" : ""}`;

  return (
    <article
      className="bk-msg bk-msg--assistant"
      aria-label={label}
      aria-busy={message.isStreaming}
    >
      {showBubble ? (
        <div
          className={
            wide
              ? "bk-bubble bk-bubble--assistant bk-bubble--wide"
              : "bk-bubble bk-bubble--assistant"
          }
        >
          {steps.length > 0 ? (
            <div className={hasText ? "bk-msg-block" : undefined}>
              <StepList steps={steps} />
            </div>
          ) : null}

          {hasText ? (
            <div className="bk-prose">
              {segments.map((segment, index) =>
                segment.type === "text" ? (
                  <MarkdownLite
                    key={index}
                    text={segment.text}
                    caret={
                      message.isStreaming &&
                      !running &&
                      index === segments.length - 1
                    }
                  />
                ) : (
                  <VisualizationPlaceholder key={index} raw={segment.raw} />
                )
              )}
            </div>
          ) : null}

          {showEvidence && hasEvidence ? (
            <ToolEvidencePanel parts={parts} />
          ) : null}
        </div>
      ) : null}

      {emptyStopped ? (
        <div className="bk-bubble bk-bubble--assistant">
          <p className="bk-prose text-text-muted">Stopped before an answer</p>
        </div>
      ) : null}

      {interrupted ? (
        <div className="bk-msg-flag">
          <TriangleAlert aria-hidden="true" />
          Response was interrupted
        </div>
      ) : null}

      {!message.isStreaming ? (
        <div className="bk-msg-meta">
          <time dateTime={message.timestamp}>{time}</time>
          {stopped && !emptyStopped ? <span>Stopped</span> : null}
          {hasText ? <CopyButton content={message.content} /> : null}
        </div>
      ) : null}
    </article>
  );
}

export function ChatMessageBubble({
  message,
}: {
  message: ChatMessageData;
}): React.JSX.Element {
  return message.role === "user" ? (
    <UserBubble message={message} />
  ) : (
    <AssistantBubble message={message} />
  );
}
