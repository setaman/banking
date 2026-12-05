/**
 * Pure dashboard builders (DESIGN-SYSTEM §5.4, §5.5, §7.4-§7.6a, §8.6a, §9.1).
 *
 * Inputs are plain data (transactions, current balances per account, the
 * selected range and today), so the same code runs in the server action and
 * in `scripts/checks/dashboard.check.ts` without a database.
 */

import type { UnifiedTransaction } from "@/lib/banking/types";
import { isInternalTransfer } from "@/lib/banking/internal-transfer";
import { formatDate } from "@/lib/format";
import { buildMonthEndBalances, type MonthEndBalance } from "./balance-series";
import { calculateMonthlyAverages } from "./calculations";
import { groupCategories, spendByCategory } from "./category-groups";
import {
  computeChange,
  noteIndicator,
  type ChangeIndicator,
} from "./change-indicator";
import {
  MAX_RANGE_MONTHS,
  formatMonthCount,
  formatMonthSpan,
  getCompleteMonths,
  getCompleteMonthsInRange,
  listCompleteMonths,
  monthEnd,
  monthOf,
  monthShortName,
  monthStart,
  nextMonth,
  todayIso,
  type CompleteMonths,
} from "./complete-months";
import type { CategoryGroups } from "./category-groups";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DashboardAccount {
  id: string;
  name: string;
  type: string;
  balance: number;
}

export interface SparkMonth {
  /** `YYYY-MM`. */
  month: string;
  income: number;
  expenses: number;
  net: number;
  /** Percent of income saved; `null` when the month has no income. */
  savingsRate: number | null;
  /** True for a month the data does not cover completely (e.g. "Nov so far"). */
  incomplete: boolean;
}

export interface AverageColumn {
  month: string;
  /** "Jun". */
  label: string;
  income: number;
  expenses: number;
  net: number;
  /** The incomplete month kept as a column but not averaged. */
  incomplete: boolean;
}

export interface DashboardAverages {
  /**
   * "range": the complete months inside the selected range (two or more).
   * "recent": the range holds fewer than two complete months (a week, a
   * single month, "last 30 days"), so the most recent complete months up to
   * the range end are used instead.
   */
  basis: "range" | "recent";
  /** Complete months (`YYYY-MM`) the averages cover. */
  months: string[];
  /** "Jun to Oct 2026". */
  spanLabel: string;
  /** "5-month avg". */
  countLabel: string;
  income: number;
  expenses: number;
  net: number;
  /** Average expense-to-income ratio in percent; `null` without income. */
  expenseToIncomeAvg: number | null;
  /** Columns for the mini charts (complete months plus the incomplete one), max 12. */
  columns: AverageColumn[];
  /** "Nov so far" when an incomplete month follows the averaged span. */
  currentLabel: string | null;
}

export interface DashboardChanges {
  income: ChangeIndicator | null;
  expenses: ChangeIndicator | null;
  net: ChangeIndicator | null;
  savingsRate: ChangeIndicator | null;
  expenseToIncome: ChangeIndicator | null;
}

export interface DashboardHero {
  /** Name of the selected account; `null` for "All accounts". */
  accountName: string | null;
  /** Total balance at the end of the selected period (current balance if it is today). */
  total: number;
  /** Month-end totals, six months ending with the selected period's last month. */
  monthEnds: MonthEndBalance[];
  /** Change versus the previous month end; `pct` is `null` when that balance is 0. */
  vsPrevMonthEnd: {
    amount: number;
    pct: number | null;
    dateLabel: string;
  } | null;
  /** Change since the first month end of the sparkline. */
  sinceStart: { amount: number; dateLabel: string } | null;
}

export interface DashboardBuildInput {
  /** Full history, with internal transfers (they are dropped for flows). */
  transactions: readonly UnifiedTransaction[];
  /** Accounts that count, with their current balance. */
  accounts: readonly DashboardAccount[];
  /** Selected range, ISO dates; both optional (open range). */
  startDate?: string;
  endDate?: string;
  /** Restrict flows and balances to one account. */
  accountId?: string;
  /** ISO date treated as today (default: current date). */
  today?: string;
}

export interface DashboardBuild {
  sparkMonths: SparkMonth[];
  averages: DashboardAverages;
  changes: DashboardChanges;
  /** Balance today (range-independent), with the six-month sparkline. */
  hero: DashboardHero;
  /** Month-end balances for `sparkMonths` (six months, hero context). */
  balanceMonthEnds: MonthEndBalance[];
  /** Months the selected range touches (income vs expenses chart). */
  chartMonths: SparkMonth[];
  /** Month-end balances for `chartMonths` (balance history chart). */
  chartMonthEnds: MonthEndBalance[];
  categoryGroups: CategoryGroups;
  transactionCount: number;
  periodLabel: string;
  /** ISO date the period actually covers to (the end, clamped to today). */
  periodTo: string;
  /** Transactions of the selected period (internal transfers excluded). */
  periodStats: PeriodTotals;
}

export interface PeriodTotals {
  income: number;
  expenses: number;
  net: number;
  /** Percent; `null` without income. */
  savingsRate: number | null;
  /** Percent; `null` without income. */
  expenseToIncome: number | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const round2 = (n: number): number => Math.round(n * 100) / 100;

function previousMonth(month: string): string {
  const y = Number(month.substring(0, 4));
  const m = Number(month.substring(5, 7));
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000
  );
}

function totalsOf(txs: readonly UnifiedTransaction[]): PeriodTotals {
  let income = 0;
  let expenses = 0;
  for (const tx of txs) {
    if (tx.amount > 0) income += tx.amount;
    else expenses += Math.abs(tx.amount);
  }
  income = round2(income);
  expenses = round2(expenses);
  const net = round2(income - expenses);
  return {
    income,
    expenses,
    net,
    savingsRate: income > 0 ? (net / income) * 100 : null,
    expenseToIncome: income > 0 ? (expenses / income) * 100 : null,
  };
}

function inRange(
  txs: readonly UnifiedTransaction[],
  from: string,
  to: string
): UnifiedTransaction[] {
  return txs.filter((t) => t.bookingDate >= from && t.bookingDate <= to);
}

/** Last N calendar months ending with `last` (chronological). */
function monthsEndingWith(last: string, count: number): string[] {
  const out: string[] = [];
  let m = last;
  for (let i = 0; i < count; i++) {
    out.unshift(m);
    m = previousMonth(m);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

/**
 * Six months ending with `lastMonth`, each with income, expenses, net and
 * savings rate. Months before the first booking are left out.
 */
export function buildSparkMonths(
  flowTxs: readonly UnifiedTransaction[],
  lastMonth: string,
  today: string
): SparkMonth[] {
  const firstDate = flowTxs.reduce<string | null>(
    (min, t) => (min === null || t.bookingDate < min ? t.bookingDate : min),
    null
  );
  if (firstDate === null) return [];
  const complete = new Set(listCompleteMonths(flowTxs, today));
  // A leading month the data only partly covers (account connected mid-month)
  // would show a lone expense bar and a misleading net, so it is left out
  // unless it is the selected month itself (spec 5.5).
  const firstMonth = monthOf(firstDate);
  const firstPartial = firstDate > monthStart(firstMonth);
  return monthsEndingWith(lastMonth, 6)
    .filter((m) => m >= firstMonth)
    .filter((m) => !(firstPartial && m === firstMonth && m !== lastMonth))
    .map((month) => {
      const t = totalsOf(
        flowTxs.filter((tx) => monthOf(tx.bookingDate) === month)
      );
      return {
        month,
        income: t.income,
        expenses: t.expenses,
        net: t.net,
        savingsRate: t.savingsRate,
        incomplete: !complete.has(month),
      };
    });
}

/**
 * Months for the two bottom charts: every calendar month the selected range
 * touches, with totals from transactions INSIDE the range only. A month is
 * `incomplete` when the range covers it only partly or it is the current
 * unfinished month. Months before the first booking are left out. A partly
 * covered LEADING month is dropped when at least two months remain.
 *
 * A range that touches only one month (or leaves one after the cut) gives a
 * single useless bar, so it falls back to the six-month context ending with
 * that month (`buildSparkMonths`).
 */
export function buildRangeMonths(
  flowTxs: readonly UnifiedTransaction[],
  startDate: string,
  effectiveEnd: string,
  today: string
): SparkMonth[] {
  const lastMonth = monthOf(effectiveEnd);
  const firstDate = flowTxs.reduce<string | null>(
    (min, t) => (min === null || t.bookingDate < min ? t.bookingDate : min),
    null
  );
  if (firstDate === null) return [];
  const firstMonth = monthOf(firstDate);
  const months: string[] = [];
  for (
    let m = monthOf(startDate);
    m <= lastMonth && months.length < 600;
    m = nextMonth(m)
  ) {
    if (m >= firstMonth) months.push(m);
  }
  if (monthOf(startDate) === lastMonth || months.length < 2) {
    return buildSparkMonths(flowTxs, lastMonth, today);
  }
  // A leading month the range or the data covers only partly (rolling presets
  // start mid-month, the account was connected mid-month) would show as a
  // stub that looks like a bad month, so it is dropped (spec 5.5), but only
  // when at least two months remain.
  const leadMonth = months[0];
  const leadPartial =
    (leadMonth === monthOf(startDate) && startDate > monthStart(leadMonth)) ||
    (leadMonth === firstMonth && firstDate > monthStart(leadMonth));
  if (leadPartial && months.length - 1 >= 2) months.shift();
  const complete = new Set(listCompleteMonths(flowTxs, today));
  return months.map((month) => {
    const t = totalsOf(
      inRange(flowTxs, startDate, effectiveEnd).filter(
        (tx) => monthOf(tx.bookingDate) === month
      )
    );
    const partlyCovered =
      startDate > monthStart(month) || effectiveEnd < monthEnd(month);
    return {
      month,
      income: t.income,
      expenses: t.expenses,
      net: t.net,
      savingsRate: t.savingsRate,
      incomplete: partlyCovered || !complete.has(month),
    };
  });
}

/** Averages card data (§7.6a, §8.7 "Multi-month selection"). */
export function buildAverages(
  flowTxs: readonly UnifiedTransaction[],
  startDate: string | undefined,
  endDate: string | undefined,
  today: string
): DashboardAverages {
  // A range over several months with fewer than 2 complete months inside it
  // (e.g. "last 30 days") falls back to the single-month rule.
  const rangeSpans =
    startDate !== undefined &&
    endDate !== undefined &&
    monthOf(startDate) !== monthOf(endDate);
  const spansMonths =
    rangeSpans &&
    getCompleteMonthsInRange(flowTxs, startDate, endDate, today).length >= 2;
  const effStart = spansMonths ? startDate : endDate;

  const result = calculateMonthlyAverages({
    totalIncome: 0,
    totalExpenses: 0,
    netCashFlow: 0,
    startDate: effStart,
    endDate,
    transactions: flowTxs,
    today,
  });
  const months = result.monthsUsed;

  // Incomplete month shown as its own column, never averaged.
  let current: CompleteMonths["current"] = null;
  if (spansMonths) {
    const last = monthOf(endDate);
    const complete = new Set(listCompleteMonths(flowTxs, today));
    const hasData = flowTxs.some((t) => monthOf(t.bookingDate) === last);
    if (hasData && !complete.has(last) && monthEnd(last) >= endDate) {
      current = { month: last, label: `${monthShortName(last)} so far` };
    }
  } else {
    current = getCompleteMonths(flowTxs, {
      today,
      endMonth: endDate ? monthOf(endDate) : undefined,
    }).current;
  }

  const keys = [...months, ...(current ? [current.month] : [])].slice(
    -MAX_RANGE_MONTHS
  );
  const columns: AverageColumn[] = keys.map((month) => {
    const t = totalsOf(
      flowTxs.filter((tx) => monthOf(tx.bookingDate) === month)
    );
    return {
      month,
      label: monthShortName(month),
      income: t.income,
      expenses: t.expenses,
      net: t.net,
      incomplete: current !== null && month === current.month,
    };
  });

  return {
    basis: spansMonths ? "range" : "recent",
    months,
    spanLabel: formatMonthSpan(months),
    countLabel: formatMonthCount(months.length),
    income: result.avgMonthlyIncome,
    expenses: result.avgMonthlyExpenses,
    net: result.avgMonthlyNet,
    expenseToIncomeAvg:
      result.avgMonthlyIncome > 0
        ? (result.avgMonthlyExpenses / result.avgMonthlyIncome) * 100
        : null,
    columns,
    currentLabel: current ? current.label : null,
  };
}

/**
 * Previous period (§5.4): a whole calendar month (or the current month so
 * far) compares with the whole previous month ("vs Oct"); any other range
 * compares with the preceding range of the same length.
 */
export function previousPeriod(
  startDate: string,
  endDate: string,
  today: string
): { from: string; to: string; vsLabel: string } {
  const month = monthOf(startDate);
  const wholeMonth =
    startDate === monthStart(month) &&
    monthOf(endDate) === month &&
    (endDate === monthEnd(month) || endDate >= today);
  // The current month is incomplete: compare like for like, 1-5 Dec with
  // 1-5 Nov, never with all of November.
  const partial = wholeMonth && endDate >= today && today < monthEnd(month);
  if (partial) {
    const prev = previousMonth(month);
    const day = Number(today.substring(8, 10));
    const lastDay = Number(monthEnd(prev).substring(8, 10));
    const upTo = Math.min(day, lastDay);
    const name = monthShortName(prev);
    return {
      from: monthStart(prev),
      to: `${prev}-${String(upTo).padStart(2, "0")}`,
      vsLabel: upTo === 1 ? `vs 1 ${name}` : `vs 1\u2013${upTo} ${name}`,
    };
  }
  if (wholeMonth) {
    const prev = previousMonth(month);
    return {
      from: monthStart(prev),
      to: monthEnd(prev),
      vsLabel: `vs ${monthShortName(prev)}`,
    };
  }
  // Any other range compares with the preceding range of the same length; a
  // range reaching past today counts only up to today.
  const effectiveEnd = endDate > today ? today : endDate;
  const length = daysBetween(startDate, effectiveEnd) + 1;
  const to = addDays(startDate, -1);
  return {
    from: addDays(to, -(length - 1)),
    to,
    vsLabel: "vs previous period",
  };
}

/** Previous figures under 1 € count as "none". */
const NEAR_ZERO = 1;

/** The five stat-tile change indicators (§5.4). */
export function buildChanges(
  current: PeriodTotals,
  previous: PeriodTotals | null,
  vsLabel: string
): DashboardChanges {
  if (previous === null) {
    return {
      income: null,
      expenses: null,
      net: null,
      savingsRate: null,
      expenseToIncome: null,
    };
  }
  // A previous period with no income or no expenses has nothing to compare
  // with: a delta like "+3.881 €" or "+373 %" would mislead (spec 5.4).
  const noIncome = previous.income < NEAR_ZERO;
  const noExpenses = previous.expenses < NEAR_ZERO;
  const incomeNote = noIncome
    ? noteIndicator("No income in previous period")
    : null;
  return {
    income:
      incomeNote ??
      computeChange({
        current: current.income,
        previous: previous.income,
        kind: "amount",
        goodWhen: "up",
        vsLabel,
      }),
    expenses: noExpenses
      ? noteIndicator("No expenses in previous period")
      : computeChange({
          current: current.expenses,
          previous: previous.expenses,
          kind: "amount",
          goodWhen: "down",
          vsLabel,
        }),
    net:
      noIncome && noExpenses
        ? noteIndicator("No activity in previous period")
        : computeChange({
            current: current.net,
            previous: previous.net,
            kind: "amount",
            goodWhen: "up",
            vsLabel,
          }),
    savingsRate:
      incomeNote ??
      computeChange({
        current: current.savingsRate,
        previous: previous.savingsRate,
        kind: "rate",
        goodWhen: "up",
        vsLabel,
      }),
    expenseToIncome:
      incomeNote ??
      computeChange({
        current: current.expenseToIncome,
        previous: previous.expenseToIncome,
        kind: "rate",
        goodWhen: "down",
        vsLabel,
      }),
  };
}

/** Hero tile data (§7.4). */
export function buildHero(
  monthEnds: readonly MonthEndBalance[],
  accountName: string | null = null
): DashboardHero {
  const last = monthEnds[monthEnds.length - 1];
  if (!last) {
    return {
      accountName,
      total: 0,
      monthEnds: [],
      vsPrevMonthEnd: null,
      sinceStart: null,
    };
  }
  const prev = monthEnds.length > 1 ? monthEnds[monthEnds.length - 2] : null;
  const first = monthEnds[0];
  return {
    accountName,
    total: last.total,
    monthEnds: [...monthEnds],
    vsPrevMonthEnd: prev
      ? {
          amount: round2(last.total - prev.total),
          pct:
            prev.total !== 0
              ? ((last.total - prev.total) / Math.abs(prev.total)) * 100
              : null,
          dateLabel: formatDate(prev.date),
        }
      : null,
    sinceStart:
      monthEnds.length > 1
        ? {
            amount: round2(last.total - first.total),
            dateLabel: formatDate(first.date),
          }
        : null,
  };
}

/** Builds every new dashboard figure from plain data. */
export function buildDashboardData(input: DashboardBuildInput): DashboardBuild {
  const today = input.today ?? todayIso();
  const scoped = input.accountId
    ? input.transactions.filter((t) => t.accountId === input.accountId)
    : [...input.transactions];
  const flowTxs = scoped.filter((t) => !isInternalTransfer(t));

  const firstDate = flowTxs.reduce<string | null>(
    (min, t) => (min === null || t.bookingDate < min ? t.bookingDate : min),
    null
  );
  const startDate = input.startDate ?? firstDate ?? today;
  const endDate = input.endDate ?? today;
  const effectiveEnd = endDate > today ? today : endDate;
  const lastMonth = monthOf(endDate);

  const periodTxs = inRange(flowTxs, startDate, endDate);
  const periodStats = totalsOf(periodTxs);

  const prev =
    input.startDate && input.endDate
      ? previousPeriod(startDate, endDate, today)
      : null;
  const prevTxs = prev ? inRange(flowTxs, prev.from, prev.to) : [];
  const prevTotals = prevTxs.length > 0 ? totalsOf(prevTxs) : null;

  const sparkMonths = buildSparkMonths(flowTxs, lastMonth, today);
  const balanceAccounts = (
    input.accountId
      ? input.accounts.filter((a) => a.id === input.accountId)
      : [...input.accounts]
  ).map((a) => ({ id: a.id, balance: a.balance }));
  const monthEnds = buildMonthEndBalances(
    sparkMonths.map((m) => m.month),
    balanceAccounts,
    scoped,
    today
  );

  const chartMonths = buildRangeMonths(flowTxs, startDate, effectiveEnd, today);
  const chartMonthEnds = buildMonthEndBalances(
    chartMonths.map((m) => m.month),
    balanceAccounts,
    scoped,
    today
  );

  const heroMonthEnds = buildMonthEndBalances(
    monthsEndingWith(monthOf(today), 6).filter(
      (m) => firstDate === null || m >= monthOf(firstDate)
    ),
    balanceAccounts,
    scoped,
    today
  );

  return {
    sparkMonths,
    averages: buildAverages(flowTxs, input.startDate, input.endDate, today),
    changes: buildChanges(
      periodStats,
      prevTotals,
      prev ? prev.vsLabel : "vs previous period"
    ),
    // The hero is "balance today": it does not follow the selected range.
    // With an account selected every hero figure is for that account only.
    hero: buildHero(
      heroMonthEnds,
      input.accountId
        ? (input.accounts.find((a) => a.id === input.accountId)?.name ?? null)
        : null
    ),
    balanceMonthEnds: monthEnds,
    chartMonths,
    chartMonthEnds,
    categoryGroups: groupCategories(spendByCategory(periodTxs)),
    transactionCount: periodTxs.length,
    periodLabel:
      startDate >= effectiveEnd
        ? formatDate(effectiveEnd)
        : `${formatDate(startDate)} to ${formatDate(effectiveEnd)}`,
    periodTo: effectiveEnd,
    periodStats,
  };
}
