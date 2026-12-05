/**
 * Buckets for the two bottom dashboard charts (DESIGN-SYSTEM §8.6, §9.1).
 *
 * The charts show EXACTLY the selected period [start, effectiveEnd], split
 * into buckets whose size depends on the period's length:
 *
 * - up to 62 days: one bucket per day (every day, zero days included)
 * - 63 to 186 days: one bucket per ISO week (Monday start), edge weeks clipped
 * - longer: one bucket per calendar month, edge months clipped
 *
 * Totals count only transactions inside the range and inside the bucket.
 * Pure: plain data in, plain data out, ISO `YYYY-MM-DD` dates.
 */

import type { UnifiedTransaction } from "@/lib/banking/types";
import { formatDate, formatDateRange, formatDayMonth } from "@/lib/format";
import {
  buildBalancesAtDates,
  type AccountBalanceInput,
} from "./balance-series";
import {
  monthEnd,
  monthOf,
  monthShortName,
  monthStart,
  nextMonth,
} from "./complete-months";

export type ChartGranularity = "day" | "week" | "month";

/** Longest range (in days) drawn with one bucket per day. */
export const MAX_DAY_BUCKET_DAYS = 62;
/** Longest range (in days) drawn with one bucket per ISO week. */
export const MAX_WEEK_BUCKET_DAYS = 186;

export interface ChartBucket {
  /** Day `YYYY-MM-DD`, week start `YYYY-MM-DD` (Monday), month `YYYY-MM`. */
  key: string;
  /** First day inside the bucket (clipped to the range). */
  from: string;
  /** Last day inside the bucket (clipped to the range). */
  to: string;
  granularity: ChartGranularity;
  /** Short label: day "5 Dec", week "30 Nov" (first day), month "Dec". */
  label: string;
  income: number;
  expenses: number;
  net: number;
  /** The range cuts the bucket short (first or last week or month). */
  partial: boolean;
  /** The bucket contains today and is not finished yet. */
  incomplete: boolean;
}

/** Bucket facts the labelling helpers need. */
export type BucketLike = Pick<
  ChartBucket,
  "key" | "from" | "to" | "granularity" | "label" | "partial" | "incomplete"
>;

/** End-of-bucket balances: one entry per bucket, same order. */
export interface BucketBalance extends BucketLike {
  /** The date the balance is measured at (end of the bucket). */
  date: string;
  /** Sum over all given accounts. */
  total: number;
  /** Balance per account id. */
  byAccount: Record<string, number>;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/** ISO date `days` after `iso` (negative goes back). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000
  );
}

/** Monday of the ISO week that holds `iso`. */
function weekStartOf(iso: string): string {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((dow + 6) % 7));
}

/** Bucket size for a range of `days` days (inclusive count). */
export function pickGranularity(days: number): ChartGranularity {
  if (days <= MAX_DAY_BUCKET_DAYS) return "day";
  if (days <= MAX_WEEK_BUCKET_DAYS) return "week";
  return "month";
}

interface Segment {
  key: string;
  /** Natural first and last day of the bucket (before clipping). */
  naturalFrom: string;
  naturalTo: string;
}

function segmentsFor(
  granularity: ChartGranularity,
  start: string,
  end: string
): Segment[] {
  const out: Segment[] = [];
  if (granularity === "day") {
    for (let d = start; d <= end; d = addDays(d, 1)) {
      out.push({ key: d, naturalFrom: d, naturalTo: d });
    }
  } else if (granularity === "week") {
    for (let m = weekStartOf(start); m <= end; m = addDays(m, 7)) {
      out.push({ key: m, naturalFrom: m, naturalTo: addDays(m, 6) });
    }
  } else {
    for (let m = monthOf(start); m <= monthOf(end); m = nextMonth(m)) {
      out.push({ key: m, naturalFrom: monthStart(m), naturalTo: monthEnd(m) });
    }
  }
  return out;
}

function keyOf(granularity: ChartGranularity, date: string): string {
  if (granularity === "day") return date;
  if (granularity === "week") return weekStartOf(date);
  return monthOf(date);
}

/**
 * Buckets covering exactly [`startDate`, `effectiveEnd`]. The start is moved
 * up to the first booking (nothing to show before it), so "All time" begins
 * with the first booking. Empty without bookings or when the range holds no
 * day after that.
 *
 * @param flowTxs - Transactions that count as flows (no internal transfers).
 * @param effectiveEnd - Range end, already clamped to today.
 */
export function buildChartBuckets(
  flowTxs: readonly UnifiedTransaction[],
  startDate: string,
  effectiveEnd: string,
  today: string
): ChartBucket[] {
  const firstDate = flowTxs.reduce<string | null>(
    (min, t) => (min === null || t.bookingDate < min ? t.bookingDate : min),
    null
  );
  if (firstDate === null) return [];
  const start = startDate < firstDate ? firstDate : startDate;
  if (start > effectiveEnd) return [];

  const granularity = pickGranularity(daysBetween(start, effectiveEnd) + 1);
  const buckets: ChartBucket[] = segmentsFor(
    granularity,
    start,
    effectiveEnd
  ).map((seg) => {
    const from = seg.naturalFrom < start ? start : seg.naturalFrom;
    const to = seg.naturalTo > effectiveEnd ? effectiveEnd : seg.naturalTo;
    return {
      key: seg.key,
      from,
      to,
      granularity,
      label:
        granularity === "month"
          ? monthShortName(seg.key)
          : formatDayMonth(from),
      income: 0,
      expenses: 0,
      net: 0,
      partial: from > seg.naturalFrom || to < seg.naturalTo,
      incomplete: seg.naturalFrom <= today && today <= seg.naturalTo,
    };
  });

  const index = new Map(buckets.map((b, i) => [b.key, i]));
  for (const tx of flowTxs) {
    if (tx.bookingDate < start || tx.bookingDate > effectiveEnd) continue;
    const bucket = buckets[index.get(keyOf(granularity, tx.bookingDate)) ?? -1];
    if (!bucket) continue;
    if (tx.amount > 0) bucket.income += tx.amount;
    else bucket.expenses += Math.abs(tx.amount);
  }
  for (const b of buckets) {
    b.income = round2(b.income);
    b.expenses = round2(b.expenses);
    b.net = round2(b.income - b.expenses);
  }
  return buckets;
}

/**
 * Balance of every account (and the total) at the END of each bucket
 * (end of day for day buckets), worked backwards from the current balances.
 *
 * @param scoped - Full history of the scoped accounts, internal transfers included.
 */
export function buildChartBalances(
  buckets: readonly ChartBucket[],
  accounts: readonly AccountBalanceInput[],
  scoped: readonly UnifiedTransaction[],
  today: string
): BucketBalance[] {
  const at = buildBalancesAtDates(
    buckets.map((b) => (b.to > today ? today : b.to)),
    accounts,
    scoped
  );
  return buckets.map((b, i) => ({
    key: b.key,
    from: b.from,
    to: b.to,
    granularity: b.granularity,
    label: b.label,
    partial: b.partial,
    incomplete: b.incomplete,
    ...at[i],
  }));
}

// ---------------------------------------------------------------------------
// Labels (shared by both charts)
// ---------------------------------------------------------------------------

/** "day", "week" or "month". */
export const GRANULARITY_NOUN: Readonly<Record<ChartGranularity, string>> = {
  day: "day",
  week: "week",
  month: "month",
};

/** Px one x-axis label needs, with air between neighbours. */
export function bucketLabelSlot(granularity: ChartGranularity): number {
  return granularity === "month" ? 30 : 36;
}

/** The exact range the buckets cover: "1–5 Dec 2026". */
export function bucketsRangeLabel(buckets: readonly BucketLike[]): string {
  if (buckets.length === 0) return "";
  return formatDateRange(buckets[0].from, buckets[buckets.length - 1].to);
}

/** True when the buckets reach over a year boundary. */
export function bucketsSpanYears(buckets: readonly BucketLike[]): boolean {
  if (buckets.length === 0) return false;
  return (
    buckets[0].from.slice(0, 4) !== buckets[buckets.length - 1].to.slice(0, 4)
  );
}

/**
 * Tooltip heading naming the exact span: "5 Dec 2026", "1–7 Dec 2026 (part of
 * week)", "Nov 2026", "1–5 Dec 2026 (part of month)".
 */
export function bucketTitle(b: BucketLike): string {
  const span =
    b.granularity === "day"
      ? formatDate(b.from)
      : b.granularity === "month" && !b.partial
        ? `${monthShortName(b.key)} ${b.key.slice(0, 4)}`
        : formatDateRange(b.from, b.to);
  if (b.partial) return `${span} (part of ${GRANULARITY_NOUN[b.granularity]})`;
  return b.incomplete ? `${span} (so far)` : span;
}

/**
 * X-axis label of bucket `i`. Days show the day number, with the month on
 * the first bucket and on the 1st. Over several years the year goes on a
 * second line under the first label and wherever the year changes
 * (`forceYear` adds it to a label the caller knows is the first one shown).
 */
export function bucketAxisLabel(
  buckets: readonly BucketLike[],
  i: number,
  forceYear = false
): string {
  const b = buckets[i];
  if (!b) return "";
  const name =
    b.granularity === "day" && i > 0 && b.from.slice(8) !== "01"
      ? String(Number(b.from.slice(8)))
      : b.label;
  if (!bucketsSpanYears(buckets)) return name;
  const year = b.from.slice(0, 4);
  const prevYear = i > 0 ? buckets[i - 1].from.slice(0, 4) : null;
  return forceYear || prevYear !== year ? `${name}\n${year}` : name;
}
