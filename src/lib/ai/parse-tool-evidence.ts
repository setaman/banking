/**
 * parse-tool-evidence — defensive zod parsing of the two finance tools that
 * return individual transaction line items (`search_transactions`,
 * `get_largest_expenses`). This is the only place `part.output` is read at
 * the UI layer; every other tool returns aggregated statistics that are
 * still narrated in prose.
 *
 * `part.output` is `unknown` here — it can be malformed (a future tool
 * change, a provider quirk) or stale (a conversation restored from
 * localStorage against an older tool shape). Parsing is fully defensive via
 * `safeParse`: any mismatch returns `null` rather than throwing, so a bad
 * tool output can never crash the chat — it simply means no evidence panel
 * is rendered for that tool call.
 *
 * Zod object schemas strip unknown keys by default (confirmed against the
 * zod 4 installed in this repo), so the backend is free to return additional
 * fields (`note`, `appliedFilters`, ...) without this parser needing to list
 * every one of them. Every field beyond the row arrays themselves is kept
 * optional so the panel still degrades gracefully if a field is absent
 * (e.g. an older persisted conversation, or a future tool trimming a field).
 */

import { z } from "zod";

/**
 * Validates a REQUIRED date string as ISO `YYYY-MM-DD` via `z.iso.date()`,
 * but never fails the parse on a malformed value — `.catch()` substitutes
 * the original raw value instead (or `""` if the value wasn't even a
 * string).
 *
 * Why not just `z.iso.date()` directly: this schema sits inside
 * `z.array(transactionEntrySchema)`, and `safeParse` fails an array (and
 * everything nested above it) the moment ANY single element fails ANY
 * field. Given this module's `null`-on-failure contract (see the file
 * banner above), one row with a stale/provider-malformed date would
 * silently blank out the ENTIRE evidence panel — including every other,
 * perfectly valid row — which is a strictly worse outcome than rendering
 * that one row's raw date string. The panel already renders defensively:
 * `formatShortDate`/`buildDateRangeText` in `tool-evidence-panel.tsx` wrap
 * `date-fns` parsing in `try`/`catch` and fall back to the raw string on
 * failure, so a malformed value here degrades to an odd-looking date cell
 * rather than a crash or a missing panel.
 */
const lenientIsoDate = z.iso
  .date()
  .catch((ctx) => (typeof ctx.value === "string" ? ctx.value : ""));

/**
 * Same reasoning as `lenientIsoDate`, but for optional/nullable date
 * strings (`appliedFilters.startDate`/`endDate`). These are pure
 * provenance metadata (used only to render the "Searched: ..." caption),
 * so a malformed value here has even less business taking down the whole
 * transaction table than a malformed row date would. Also closes a
 * pre-existing hole: the previous bare `z.string().nullable().optional()`
 * already failed the ENTIRE parse for a non-string value (e.g. a stray
 * number) — `.catch()` now degrades that case to `null` instead.
 */
const lenientIsoDateNullable = z.iso
  .date()
  .nullable()
  .optional()
  .catch((ctx) => (typeof ctx.value === "string" ? ctx.value : null));

const transactionEntrySchema = z.object({
  date: lenientIsoDate,
  amount: z.number(),
  description: z.string(),
  counterparty: z.string(),
  category: z.string(),
});

export type TransactionEntry = z.infer<typeof transactionEntrySchema>;

/** Mirrors `SearchTransactionsAppliedFilters` — kept independent (not
 * imported) so this UI-layer parser has no compile-time coupling to the
 * tool implementation. Every field is optional/nullable so a partially
 * shaped or missing `appliedFilters` object still parses. */
const appliedFiltersSchema = z.object({
  search: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  startDate: lenientIsoDateNullable,
  endDate: lenientIsoDateNullable,
  direction: z.enum(["debit", "credit"]).nullable().optional(),
  minAmount: z.number().nullable().optional(),
  maxAmount: z.number().nullable().optional(),
});

export type AppliedFilters = z.infer<typeof appliedFiltersSchema>;

const searchTransactionsOutputSchema = z.object({
  transactions: z.array(transactionEntrySchema),
  // Older persisted outputs only carry `totalMatches`; newer ones also carry
  // `totalMatched` (same value). Either is accepted.
  totalMatches: z.number().int().nonnegative().optional(),
  totalMatched: z.number().int().nonnegative().optional(),
  // Preferred truncation signal — an explicit flag is more trustworthy than
  // inferring it, but it's optional so older/stale outputs still parse.
  truncated: z.boolean().optional(),
  appliedFilters: appliedFiltersSchema.optional(),
});

const getLargestExpensesOutputSchema = z.object({
  expenses: z.array(transactionEntrySchema),
  totalMatches: z.number().int().nonnegative(),
  truncated: z.boolean().optional(),
});

/** Which noun to use in the panel's provenance copy ("N transactions found"
 * vs "N expenses found"). */
export type EvidenceRowLabel = "transactions" | "expenses";

export interface TransactionEvidence {
  readonly toolName: string;
  readonly rows: readonly TransactionEntry[];
  readonly totalMatches: number;
  /** True when the returned rows are a partial result. Prefers the tool's
   * own `truncated` flag; falls back to `totalMatches > rows.length` when
   * the flag is absent. */
  readonly truncated: boolean;
  readonly rowLabel: EvidenceRowLabel;
  /** Only present for `search_transactions` — the filters actually applied,
   * so the panel can show what was searched for, not just that data came
   * back. `null` when the tool doesn't provide it (or isn't a search). */
  readonly appliedFilters: AppliedFilters | null;
  /** Rows actually returned (`rows.length`). */
  readonly shown: number;
  /** Rows the lookup matched in total (`totalMatches`). */
  readonly total: number;
  /** "Showing 50 of 213 matching transactions. Ask me to ..." or `null`
   * when the result is complete. */
  readonly truncationNote: string | null;
  /** "Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only", or
   * `null` when nothing was filtered / the tool reports no filters. */
  readonly filtersLine: string | null;
  /** One-line result summary for the step list ("30 found, 1 Nov to 28 Nov
   * 2026"). */
  readonly detail: string;
}

// ---------------------------------------------------------------------------
// Display text (pure, no React / no date library so scripts can unit-check it)
// ---------------------------------------------------------------------------

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

interface IsoParts {
  readonly year: number;
  readonly month: number; // 1-12
  readonly day: number;
}

function parseIso(iso: string | null | undefined): IsoParts | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return { year: Number(m[1]), month, day: Number(m[3]) };
}

/** `2026-11-28` -> `28 Nov 2026` (spec §5.3). Unparseable input is returned as is. */
export function formatEvidenceDate(iso: string): string {
  const p = parseIso(iso);
  if (!p) return iso;
  return `${p.day} ${MONTHS_SHORT[p.month - 1]} ${p.year}`;
}

/**
 * - `compact`: shortest unambiguous form: "1 to 28 Nov 2026" (same month),
 *   "1 Oct to 28 Nov 2026" (same year), else both dates in full.
 * - `detail`: "1 Nov to 28 Nov 2026" (year only once).
 * - `full`: "1 Nov 2026 to 30 Nov 2026".
 */
export type DateRangeStyle = "compact" | "detail" | "full";

/**
 * Formats an inclusive ISO date range. With only one bound: "from 1 Nov
 * 2026" / "until 28 Nov 2026". Returns `null` when neither bound is usable.
 */
export function formatDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
  style: DateRangeStyle = "full"
): string | null {
  const a = parseIso(start);
  const b = parseIso(end);
  if (!a && !b) return null;
  if (a && !b) return `from ${formatEvidenceDate(start as string)}`;
  if (!a && b) return `until ${formatEvidenceDate(end as string)}`;
  const from = a as IsoParts;
  const to = b as IsoParts;
  const sameYear = from.year === to.year;
  const sameMonth = sameYear && from.month === to.month;
  if (style === "full" || !sameYear) {
    return `${formatEvidenceDate(start as string)} to ${formatEvidenceDate(end as string)}`;
  }
  const mon = (p: IsoParts): string => MONTHS_SHORT[p.month - 1];
  if (style === "compact" && sameMonth) {
    if (from.day === to.day) return formatEvidenceDate(end as string);
    return `${from.day} to ${to.day} ${mon(to)} ${to.year}`;
  }
  return `${from.day} ${mon(from)} to ${to.day} ${mon(to)} ${to.year}`;
}

const EUR_FORMAT = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});
const EUR_FORMAT_WHOLE = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function formatEur(value: number): string {
  const f = Number.isInteger(value) ? EUR_FORMAT_WHOLE : EUR_FORMAT;
  return f.format(value).replace(/\u00a0/g, " ");
}

/**
 * "Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only". Order:
 * search terms, category, period, direction, amounts. `null` when nothing was
 * filtered.
 */
export function buildFiltersLine(
  filters: AppliedFilters | null | undefined
): string | null {
  if (!filters) return null;
  const items: string[] = [];
  const search = filters.search?.trim();
  if (search) items.push(`"${search}"`);
  if (filters.category) items.push(filters.category);
  const range = formatDateRange(filters.startDate, filters.endDate, "full");
  if (range) items.push(range);
  if (filters.direction === "debit") items.push("expenses only");
  if (filters.direction === "credit") items.push("income only");
  const min = filters.minAmount ?? null;
  const max = filters.maxAmount ?? null;
  if (min !== null && max !== null) {
    items.push(`${formatEur(min)} to ${formatEur(max)}`);
  } else if (min !== null && min > 0) {
    items.push(`at least ${formatEur(min)}`);
  } else if (max !== null) {
    items.push(`at most ${formatEur(max)}`);
  }
  return items.length > 0 ? `Filters: ${items.join(", ")}` : null;
}

function rowDateRange(rows: readonly TransactionEntry[]): {
  start: string;
  end: string;
} | null {
  const dates = rows
    .map((r) => r.date)
    .filter((d) => parseIso(d) !== null)
    .sort();
  if (dates.length === 0) return null;
  return { start: dates[0], end: dates[dates.length - 1] };
}

/** Period an evidence block covers: the rows' own span when the result is
 * complete, else the applied filter range (the rows are only a slice). */
function evidencePeriod(
  e: Pick<TransactionEvidence, "rows" | "truncated" | "appliedFilters">,
  style: DateRangeStyle
): string | null {
  const f = e.appliedFilters;
  const fromFilters = f ? formatDateRange(f.startDate, f.endDate, style) : null;
  if (e.truncated && fromFilters && f?.startDate && f?.endDate) {
    return fromFilters;
  }
  const span = rowDateRange(e.rows);
  if (span) return formatDateRange(span.start, span.end, style);
  return fromFilters;
}

function noun(label: EvidenceRowLabel, count: number): string {
  if (label === "expenses") return count === 1 ? "expense" : "expenses";
  return count === 1 ? "transaction" : "transactions";
}

/** Step-list detail line: "30 found, 1 Nov to 28 Nov 2026" or, for a capped
 * lookup, "10 largest of 63 expenses, 1 Oct to 31 Oct 2026". */
function buildDetail(
  e: Omit<TransactionEvidence, "detail">,
  style: DateRangeStyle = "detail"
): string {
  if (e.total === 0) return "No matching transactions found for this search.";
  const period = evidencePeriod(e, style);
  const head = e.truncated
    ? e.rowLabel === "expenses"
      ? `${e.shown} largest of ${e.total} expenses`
      : `${e.shown} of ${e.total} ${noun(e.rowLabel, e.total)}`
    : `${e.total} found`;
  return period ? `${head}, ${period}` : head;
}

function buildTruncationNote(
  e: Pick<TransactionEvidence, "shown" | "total" | "truncated" | "rowLabel">
): string | null {
  if (!e.truncated) return null;
  return `Showing ${e.shown} of ${e.total} matching ${e.rowLabel}. Ask me to narrow the search for the full picture.`;
}

function assemble(
  base: Omit<
    TransactionEvidence,
    "shown" | "total" | "truncationNote" | "filtersLine" | "detail"
  > & { totalMatches: number }
): TransactionEvidence {
  const withCounts = {
    ...base,
    shown: base.rows.length,
    total: base.totalMatches,
  };
  return {
    ...withCounts,
    truncationNote: buildTruncationNote(withCounts),
    filtersLine: buildFiltersLine(base.appliedFilters),
    detail: buildDetail({
      ...withCounts,
      truncationNote: null,
      filtersLine: null,
    }),
  };
}

/**
 * Validates and normalizes a tool's raw `output` into evidence the panel can
 * render. Returns `null` for any tool other than `search_transactions` /
 * `get_largest_expenses`, or when the output fails validation.
 */
export function parseTransactionEvidence(
  toolName: string,
  output: unknown
): TransactionEvidence | null {
  if (toolName === "search_transactions") {
    const result = searchTransactionsOutputSchema.safeParse(output);
    if (!result.success) return null;
    const { transactions, truncated, appliedFilters } = result.data;
    const totalMatches =
      result.data.totalMatched ??
      result.data.totalMatches ??
      transactions.length;
    return assemble({
      toolName,
      rows: transactions,
      totalMatches,
      truncated: truncated ?? totalMatches > transactions.length,
      rowLabel: "transactions",
      appliedFilters: appliedFilters ?? null,
    });
  }

  if (toolName === "get_largest_expenses") {
    const result = getLargestExpensesOutputSchema.safeParse(output);
    if (!result.success) return null;
    const { expenses, totalMatches, truncated } = result.data;
    return assemble({
      toolName,
      rows: expenses,
      totalMatches,
      truncated: truncated ?? totalMatches > expenses.length,
      rowLabel: "expenses",
      appliedFilters: null,
    });
  }

  return null;
}

/** A finished lookup, as the provenance summary needs it. */
export interface EvidenceLookup {
  readonly toolName: string;
  readonly output: unknown;
}

/**
 * The always-visible line of the "How I got this" disclosure (§7.37):
 * - no lookups: `null`
 * - one lookup that returns transactions: "Searched your transactions: 14
 *   found, 1 to 28 Nov 2026" (or "10 largest of 63 expenses, ...")
 * - one other lookup: its own past-tense label is not known here, so the
 *   caller-supplied `labelFor` is used (defaults to "1 lookup in your
 *   transactions")
 * - several: "2 lookups in your transactions"
 */
export function buildEvidenceSummary(
  lookups: readonly EvidenceLookup[],
  labelFor?: (toolName: string) => string
): string | null {
  if (lookups.length === 0) return null;
  if (lookups.length > 1) {
    return `${lookups.length} lookups in your transactions`;
  }
  const only = lookups[0];
  const evidence = parseTransactionEvidence(only.toolName, only.output);
  if (evidence) {
    if (evidence.total === 0) {
      return "Searched your transactions: nothing found";
    }
    return `Searched your transactions: ${buildDetail(evidence, "compact")}`;
  }
  return labelFor ? labelFor(only.toolName) : "1 lookup in your transactions";
}
