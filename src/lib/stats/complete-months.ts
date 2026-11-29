/**
 * Complete-months helper (DESIGN-SYSTEM §5.5, §13.2).
 *
 * Every average, baseline, projection and coverage figure must use complete
 * months only. A month is complete when
 *  - the data coverage starts on or before its first day (the earliest
 *    booking date is the start of coverage, so a partial first month is out),
 *  - its last day is before `today` (the current month is never complete), and
 *  - it does not lie after the latest booking month (no data, no average).
 *
 * The incomplete current month is exposed separately as `current` so UIs can
 * show it as its own figure ("Nov so far"), never inside an average.
 *
 * All date handling is done on ISO `YYYY-MM-DD` strings (no time zones).
 */

import type { UnifiedTransaction } from "@/lib/banking/types";

/** Default cap on the number of complete months used by averages. */
export const MAX_COMPLETE_MONTHS = 6;

/** Cap for month ranges shown in charts. */
export const MAX_RANGE_MONTHS = 12;

/** Minimum complete months for projections / volatility. */
export const MIN_COMPLETE_MONTHS = 3;

const MONTH_NAMES = [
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

export interface CompleteMonthsOptions {
  /** ISO date treated as "today" (default: the local current date). */
  today?: string;
  /** Only months up to and including this `YYYY-MM` are considered. */
  endMonth?: string;
  /** Maximum number of (most recent) complete months to return. Default 6. */
  max?: number;
}

export interface CompleteMonths {
  /** Chronological `YYYY-MM` keys, e.g. ["2026-06", …, "2026-10"]. */
  months: string[];
  count: number;
  /** "Jun to Oct 2026", "Oct 2026", "Nov 2025 to Mar 2026" or "". */
  spanLabel: string;
  /** "5-month avg". */
  countLabel: string;
  /** The incomplete month (with data) that follows the window, if any. */
  current: { month: string; label: string } | null;
}

/** Local current date as ISO `YYYY-MM-DD`. */
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** `YYYY-MM` of an ISO date string. */
export function monthOf(iso: string): string {
  return iso.substring(0, 7);
}

/** First day (`YYYY-MM-01`) of a `YYYY-MM` key. */
export function monthStart(month: string): string {
  return `${month}-01`;
}

/** Last day of a `YYYY-MM` key as ISO date. */
export function monthEnd(month: string): string {
  const y = Number(month.substring(0, 4));
  const m = Number(month.substring(5, 7));
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(last).padStart(2, "0")}`;
}

/** The month after `month` (`YYYY-MM`). */
export function nextMonth(month: string): string {
  const y = Number(month.substring(0, 4));
  const m = Number(month.substring(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

/** English short month name ("Oct") of a `YYYY-MM` key. */
export function monthShortName(month: string): string {
  return MONTH_NAMES[Number(month.substring(5, 7)) - 1] ?? month;
}

/** Span text for a chronological month list ("Jun to Oct 2026"). */
export function formatMonthSpan(months: readonly string[]): string {
  if (months.length === 0) return "";
  const first = months[0];
  const last = months[months.length - 1];
  const lastYear = last.substring(0, 4);
  if (first === last) return `${monthShortName(last)} ${lastYear}`;
  const firstLabel =
    first.substring(0, 4) === lastYear
      ? monthShortName(first)
      : `${monthShortName(first)} ${first.substring(0, 4)}`;
  return `${firstLabel} to ${monthShortName(last)} ${lastYear}`;
}

/** "5-month avg". */
export function formatMonthCount(count: number): string {
  return `${count}-month avg`;
}

interface Coverage {
  firstDate: string;
  lastMonth: string;
}

function coverageOf(txs: readonly UnifiedTransaction[]): Coverage | null {
  let first: string | null = null;
  let last: string | null = null;
  for (const tx of txs) {
    const d = tx.bookingDate;
    if (!d) continue;
    if (first === null || d < first) first = d;
    if (last === null || d > last) last = d;
  }
  if (first === null || last === null) return null;
  return { firstDate: first, lastMonth: monthOf(last) };
}

/**
 * All complete months in the data, chronological, without any cap.
 * Exported for callers that need to tag every month (see `calculateMonthlyFlow`).
 */
export function listCompleteMonths(
  txs: readonly UnifiedTransaction[],
  today: string = todayIso(),
  endMonth?: string
): string[] {
  const cov = coverageOf(txs);
  if (!cov) return [];
  const result: string[] = [];
  let m = monthOf(cov.firstDate);
  // A partial first month is skipped (coverage must start on its first day).
  if (cov.firstDate > monthStart(m)) m = nextMonth(m);
  const stop = endMonth && endMonth < cov.lastMonth ? endMonth : cov.lastMonth;
  while (m <= stop) {
    if (monthEnd(m) < today) result.push(m);
    m = nextMonth(m);
  }
  return result;
}

/**
 * Complete months for averages.
 *
 * @param txs - Transactions (callers exclude internal transfers first).
 * @param opts - `today`, `endMonth` (inclusive upper bound) and `max` (default 6).
 */
export function getCompleteMonths(
  txs: readonly UnifiedTransaction[],
  opts: CompleteMonthsOptions = {}
): CompleteMonths {
  const today = opts.today ?? todayIso();
  const max = opts.max ?? MAX_COMPLETE_MONTHS;
  const all = listCompleteMonths(txs, today, opts.endMonth);
  const months = max > 0 ? all.slice(-max) : [];

  const cov = coverageOf(txs);
  let current: CompleteMonths["current"] = null;
  if (cov) {
    const candidate = opts.endMonth ?? monthOf(today);
    const hasData =
      monthOf(cov.firstDate) <= candidate &&
      txs.some((t) => monthOf(t.bookingDate) === candidate);
    if (hasData && !all.includes(candidate) && monthEnd(candidate) >= today) {
      current = {
        month: candidate,
        label: `${monthShortName(candidate)} so far`,
      };
    }
  }

  return {
    months,
    count: months.length,
    spanLabel: formatMonthSpan(months),
    countLabel: formatMonthCount(months.length),
    current,
  };
}

/**
 * Complete months that lie fully inside `[from, to]` (ISO dates), capped at
 * the most recent 12. Used when the selected period spans several months.
 */
export function getCompleteMonthsInRange(
  txs: readonly UnifiedTransaction[],
  from: string,
  to: string,
  today: string = todayIso()
): string[] {
  return listCompleteMonths(txs, today)
    .filter((m) => monthStart(m) >= from && monthEnd(m) <= to)
    .slice(-MAX_RANGE_MONTHS);
}
