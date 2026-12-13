/**
 * tool-steps — pure helpers behind the Assistant's live step list (§7.46) and
 * the per-message metadata (stopped / interrupted / first-seen times).
 *
 * Steps are DERIVED on the client from the `parts` of the assistant message
 * that `useChat` already assembled. They are deliberately NOT streamed as
 * `data-*` parts: those would end up in the message, get persisted, be sent
 * back with the next question, and be rejected by `POST /api/chat`'s part
 * allowlist (a 400 on every follow-up).
 *
 * Everything here is free of React and of server-only imports so it can be
 * unit-checked with `npx tsx scripts/checks/assistant-engine.check.ts`.
 */

import {
  formatDateRange,
  parseTransactionEvidence,
} from "./parse-tool-evidence";

// ---------------------------------------------------------------------------
// Message metadata
// ---------------------------------------------------------------------------

/**
 * Plain-JSON metadata attached to a `UIMessage` (`message.metadata`). All
 * fields are optional so a message restored from an old localStorage blob
 * (which had no metadata at all) is simply `{}`.
 */
export interface AssistantMessageMetadata {
  /** ISO time the message first appeared. */
  readonly createdAt?: string;
  /** The user pressed Stop; the partial answer was kept. */
  readonly stopped?: boolean;
  /** The answer was cut short by an error ("Response was interrupted"). */
  readonly interrupted?: boolean;
  /** `toolCallId` (or `"__thinking__"`) -> ms since epoch it was first seen. */
  readonly stepSeenAt?: Readonly<Record<string, number>>;
}

/** Defensive read of an unknown `message.metadata`. Never throws. */
export function readMessageMetadata(value: unknown): AssistantMessageMetadata {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  const c = value as Record<string, unknown>;
  const seen: Record<string, number> = {};
  if (
    typeof c.stepSeenAt === "object" &&
    c.stepSeenAt !== null &&
    !Array.isArray(c.stepSeenAt)
  ) {
    for (const [key, v] of Object.entries(c.stepSeenAt)) {
      if (typeof v === "number" && Number.isFinite(v)) seen[key] = v;
    }
  }
  return {
    ...(typeof c.createdAt === "string" && c.createdAt.length > 0
      ? { createdAt: c.createdAt }
      : {}),
    ...(c.stopped === true ? { stopped: true } : {}),
    ...(c.interrupted === true ? { interrupted: true } : {}),
    ...(Object.keys(seen).length > 0 ? { stepSeenAt: seen } : {}),
  };
}

/** Returns a new metadata object: `existing` (any shape) overlaid with `patch`. */
export function mergeMessageMetadata(
  existing: unknown,
  patch: AssistantMessageMetadata
): AssistantMessageMetadata {
  const base = readMessageMetadata(existing);
  return {
    ...base,
    ...patch,
    ...(base.stepSeenAt || patch.stepSeenAt
      ? { stepSeenAt: { ...base.stepSeenAt, ...patch.stepSeenAt } }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Step derivation
// ---------------------------------------------------------------------------

/** Structural subset of the AI SDK's `UIMessage["parts"][number]`. */
export interface StepPartLike {
  readonly type: string;
  readonly toolCallId?: string;
  readonly toolName?: string;
  readonly state?: string;
  readonly input?: unknown;
  readonly output?: unknown;
  readonly errorText?: string;
  readonly text?: string;
}

export type StepStatus = "running" | "done" | "error";

export interface AssistantStep {
  /** `toolCallId`, or `"__thinking__"` for the placeholder row. */
  readonly id: string;
  /** "Reviewed monthly cash flow" / "Finding your largest expenses…". */
  readonly label: string;
  /** "10 largest of 63 expenses, 1 Oct to 31 Oct 2026", or `null`. */
  readonly detail: string | null;
  /** "Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only", or `null`. */
  readonly filtersLine: string | null;
  readonly status: StepStatus;
  /** Whole seconds since the step was first seen. Only for a running step;
   * for the "Thinking…" row only from 3 s. `null` otherwise. */
  readonly elapsedSec: number | null;
}

export const THINKING_STEP_ID = "__thinking__";
const THINKING_ELAPSED_FROM_SEC = 3;

interface ToolStepLabels {
  readonly running: string;
  readonly done: string;
  readonly error: string;
}

const TOOL_STEP_LABELS: Readonly<Record<string, ToolStepLabels>> = {
  search_transactions: {
    running: "Searching your transactions…",
    done: "Searched your transactions",
    error: "Could not search your transactions",
  },
  get_largest_expenses: {
    running: "Finding your largest expenses…",
    done: "Found your largest expenses",
    error: "Could not find your largest expenses",
  },
  get_accounts: {
    running: "Checking your accounts…",
    done: "Checked your accounts",
    error: "Could not check your accounts",
  },
  get_total_balance: {
    running: "Checking your balances…",
    done: "Checked your balances",
    error: "Could not check your balances",
  },
  get_monthly_cash_flow: {
    running: "Reviewing monthly cash flow…",
    done: "Reviewed monthly cash flow",
    error: "Could not review monthly cash flow",
  },
  get_category_breakdown: {
    running: "Adding up spending by category…",
    done: "Added up spending by category",
    error: "Could not add up spending by category",
  },
  get_budget_split: {
    running: "Splitting needs and wants…",
    done: "Split needs and wants",
    error: "Could not split needs and wants",
  },
  get_savings_rate: {
    running: "Calculating your savings rate…",
    done: "Calculated your savings rate",
    error: "Could not calculate your savings rate",
  },
  get_recurring_expenses: {
    running: "Looking at recurring payments…",
    done: "Found recurring payments",
    error: "Could not find recurring payments",
  },
  get_expense_volatility: {
    running: "Measuring how much spending varies…",
    done: "Measured how much spending varies",
    error: "Could not measure spending variation",
  },
  get_income_stability: {
    running: "Checking income stability…",
    done: "Checked income stability",
    error: "Could not check income stability",
  },
  get_emergency_fund: {
    running: "Sizing your safety net…",
    done: "Sized your safety net",
    error: "Could not size your safety net",
  },
  get_balance_prediction: {
    running: "Projecting your balance…",
    done: "Projected your balance",
    error: "Could not project your balance",
  },
  compare_periods: {
    running: "Comparing the two periods…",
    done: "Compared the two periods",
    error: "Could not compare the two periods",
  },
  get_spending_patterns: {
    running: "Looking at spending patterns…",
    done: "Looked at spending patterns",
    error: "Could not look at spending patterns",
  },
};

const FALLBACK_LABELS: ToolStepLabels = {
  running: "Looking at your data…",
  done: "Looked at your data",
  error: "Could not look at your data",
};

/** Past-tense label for a finished lookup ("Reviewed monthly cash flow"). */
export function getStepDoneLabel(toolName: string): string {
  return (TOOL_STEP_LABELS[toolName] ?? FALLBACK_LABELS).done;
}

/** Tool name of a tool part (`tool-<name>` or `dynamic-tool`), else `null`. */
export function getPartToolName(part: StepPartLike): string | null {
  // Claude Code executes the finance tools through an MCP server, so its
  // (dynamic) tool parts are named `mcp__finance__<tool>`.
  if (part.type === "dynamic-tool") {
    return (part.toolName ?? "unknown_tool").replace(/^mcp__finance__/, "");
  }
  if (part.type.startsWith("tool-")) return part.type.slice("tool-".length);
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Date-range detail from a tool's `startDate` / `endDate` input, if any. */
function inputPeriodDetail(input: unknown): string | null {
  if (!isRecord(input)) return null;
  const start = typeof input.startDate === "string" ? input.startDate : null;
  const end = typeof input.endDate === "string" ? input.endDate : null;
  return formatDateRange(start, end, "detail");
}

function buildDoneStep(
  part: StepPartLike,
  toolName: string,
  id: string,
  labels: ToolStepLabels
): AssistantStep {
  const evidence = parseTransactionEvidence(toolName, part.output);
  if (evidence) {
    return {
      id,
      label: labels.done,
      detail: evidence.detail,
      // An empty lookup is shown as a failed-looking row per §7.46, with the
      // "No matching transactions found" detail.
      filtersLine: evidence.filtersLine,
      status: evidence.total === 0 ? "error" : "done",
      elapsedSec: null,
    };
  }
  return {
    id,
    label: labels.done,
    detail: inputPeriodDetail(part.input),
    filtersLine: null,
    status: "done",
    elapsedSec: null,
  };
}

/**
 * Derives the step list for one assistant message.
 *
 * - No tool part yet and no text yet: a single "Thinking…" row (running).
 * - One row per tool part, in order. `input-streaming` / `input-available`
 *   are running; `output-available` is done (an empty search is `error` with
 *   "No matching transactions found for this search."); `output-error` /
 *   `output-denied` are error.
 * - `firstSeenAt` maps `toolCallId` (and `"__thinking__"`) to the ms-epoch
 *   time the client first saw it (see `collectFirstSeen`); `now` defaults to
 *   `Date.now()` and exists so the result is testable.
 */
export function deriveSteps(
  parts: readonly StepPartLike[],
  firstSeenAt: Readonly<Record<string, number>> = {},
  now: number = Date.now()
): AssistantStep[] {
  const steps: AssistantStep[] = [];

  for (const part of parts) {
    const toolName = getPartToolName(part);
    if (toolName === null) continue;
    const id = part.toolCallId ?? `${toolName}-${steps.length}`;
    const labels = TOOL_STEP_LABELS[toolName] ?? FALLBACK_LABELS;

    if (part.state === "output-available") {
      steps.push(buildDoneStep(part, toolName, id, labels));
    } else if (
      part.state === "output-error" ||
      part.state === "output-denied"
    ) {
      steps.push({
        id,
        label: labels.error,
        detail:
          part.state === "output-error" && part.errorText
            ? part.errorText
            : "This lookup did not finish.",
        filtersLine: null,
        status: "error",
        elapsedSec: null,
      });
    } else {
      const seen = firstSeenAt[id];
      steps.push({
        id,
        label: labels.running,
        detail: null,
        filtersLine: null,
        status: "running",
        elapsedSec:
          seen === undefined ? 0 : Math.max(0, Math.floor((now - seen) / 1000)),
      });
    }
  }

  if (steps.length === 0) {
    const hasText = parts.some(
      (p) => p.type === "text" && typeof p.text === "string" && p.text !== ""
    );
    if (!hasText) {
      const seen = firstSeenAt[THINKING_STEP_ID];
      const elapsed =
        seen === undefined ? 0 : Math.max(0, Math.floor((now - seen) / 1000));
      steps.push({
        id: THINKING_STEP_ID,
        label: "Thinking…",
        detail: null,
        filtersLine: null,
        status: "running",
        elapsedSec: elapsed >= THINKING_ELAPSED_FROM_SEC ? elapsed : null,
      });
    }
  }

  return steps;
}

/**
 * Returns `prev` extended with a first-seen time for every tool part (and the
 * thinking placeholder, when there is nothing else yet) that has none. Returns
 * `prev` itself when nothing is new, so it is safe in a state updater.
 */
export function collectFirstSeen(
  parts: readonly StepPartLike[],
  prev: Readonly<Record<string, number>>,
  now: number = Date.now()
): Readonly<Record<string, number>> {
  const ids: string[] = [];
  for (const part of parts) {
    if (getPartToolName(part) === null) continue;
    if (part.toolCallId) ids.push(part.toolCallId);
  }
  if (!parts.some((p) => getPartToolName(p) !== null)) {
    ids.push(THINKING_STEP_ID);
  }
  const missing = ids.filter((id) => prev[id] === undefined);
  if (missing.length === 0) return prev;
  const next: Record<string, number> = { ...prev };
  for (const id of missing) next[id] = now;
  return next;
}

/**
 * Convenience for the "How I got this" disclosure: the lookups that finished
 * (tool parts in `output-available`), in the shape `buildEvidenceSummary`
 * takes.
 */
export function finishedLookups(
  parts: readonly StepPartLike[]
): { toolName: string; output: unknown }[] {
  const out: { toolName: string; output: unknown }[] = [];
  for (const part of parts) {
    const toolName = getPartToolName(part);
    if (toolName !== null && part.state === "output-available") {
      out.push({ toolName, output: part.output });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Outgoing-request sanitising (used by `POST /api/chat`)
// ---------------------------------------------------------------------------

function isRawRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Whether a raw (unvalidated) part carries anything a model could use. */
function isUsableRawPart(part: unknown): boolean {
  if (!isRawRecord(part) || typeof part.type !== "string") return true;
  if (part.type === "text" || part.type === "reasoning") {
    return typeof part.text === "string" && part.text.trim() !== "";
  }
  if (part.type === "step-start") return false;
  if (part.type.startsWith("tool-") || part.type === "dynamic-tool") {
    // Unfinished calls are dropped by `ignoreIncompleteToolCalls` later;
    // approval states stay "usable" so the dedicated 400 guard still sees them.
    return part.state !== "input-streaming" && part.state !== "input-available";
  }
  // Unknown / disallowed part types are left for the allowlist to reject.
  return true;
}

/**
 * Removes assistant messages with no usable content (see the block comment
 * above). Anything that is not recognisably an assistant message with a
 * `parts` array is passed through untouched for normal validation.
 */
export function dropEmptyAssistantShells(rawMessages: unknown): unknown {
  if (!Array.isArray(rawMessages)) return rawMessages;
  return rawMessages.filter(
    (m) =>
      !(
        isRawRecord(m) &&
        m.role === "assistant" &&
        Array.isArray(m.parts) &&
        !m.parts.some(isUsableRawPart)
      )
  );
}
