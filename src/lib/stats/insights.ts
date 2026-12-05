/**
 * Insights engine (DESIGN-SYSTEM §9.2, §13.6).
 *
 * One pure builder per Insights card plus `buildInsights`, which assembles the
 * serialisable `InsightsData` the page renders. Every card except "last 30
 * days" works on complete months only (§5.5); the builders return a gate
 * (`status: "insufficient"`) instead of numbers when the history is too short.
 *
 * Pure: no I/O. The server action `getInsights` feeds it transactions and the
 * total balance.
 */

import type { UnifiedTransaction } from "@/lib/banking/types";
import {
  formatApproxEuro,
  formatCurrency,
  formatCurrencySigned,
  formatCurrencyWhole,
  formatDate,
  formatDayMonth,
  formatPercent,
} from "@/lib/format";
import {
  calculateBalancePrediction,
  calculateBudgetSplit,
  calculateEmergencyFund,
  calculateExpenseVolatility,
  calculateMonthlyFlow,
} from "./calculations";
import {
  MIN_COMPLETE_MONTHS,
  formatMonthSpan,
  getCompleteMonths,
  monthOf,
  monthShortName,
  todayIso,
} from "./complete-months";
import {
  detectRecurring,
  type Category,
  type RecurringTransactionGroup,
} from "./categories";
import { groupCategories, type CategoryGroup } from "./category-groups";

// --- Shared types ---

/** Result of a card builder: data, or the reason there is not enough history. */
export type InsightGate<T> = { status: "ready"; data: T } | InsightInsufficient;

export interface InsightInsufficient {
  status: "insufficient";
  /** One-sentence panel-level empty-state copy (§9.2 States). */
  title: string;
  description: string;
}

export interface InsightsBasis {
  /** Complete months used, `YYYY-MM`, chronological. */
  months: string[];
  monthCount: number;
  /** "Jun to Oct 2026". */
  spanLabel: string;
  /** Header text, the period basis shown once: "Jun to Oct 2026, complete months". */
  headerText: string;
}

export type InsightStatusTone = "negative" | "warning" | "positive";

// --- Small helpers ---

const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const round2 = (n: number): number => Math.round(n * 100) / 100;

function monthLong(month: string): string {
  return MONTH_LONG[Number(month.substring(5, 7)) - 1];
}

function monthYearLabel(month: string): string {
  return `${monthShortName(month)} ${month.substring(0, 4)}`;
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().substring(0, 10);
}

/** 0 = Sunday … 6 = Saturday, timezone independent. */
function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function sum(values: readonly number[]): number {
  return values.reduce((s, v) => s + v, 0);
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function inMonths(
  txs: readonly UnifiedTransaction[],
  months: readonly string[]
): UnifiedTransaction[] {
  const set = new Set(months);
  return txs.filter((tx) => set.has(monthOf(tx.bookingDate)));
}

/** "Needs 3 complete months, you have 1." */
function needsMonths(have: number): string {
  return `Needs ${MIN_COMPLETE_MONTHS} complete months, you have ${have}.`;
}

/** One-sentence "not enough history" state. */
function gate(title: string): InsightInsufficient {
  return { status: "insufficient", title, description: "" };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function listWithAnd(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// --- 1. Projection ---

export interface ProjectionYear {
  /** Years from now (1..10). */
  year: number;
  /** "2027". */
  label: string;
  /** "Nov 2027". */
  monthLabel: string;
  projected: number;
  lower: number;
  upper: number;
  /** "Nov 2027: about 37.877 € (likely 37.000 € to 38.753 €)". */
  tooltip: string;
}

export interface ProjectionMilestone {
  year: number;
  /** "Nov 2027, in 1 year". */
  label: string;
  /** "~37.877 €". */
  text: string;
  value: number;
}

export interface ProjectionInsight {
  /** Balance today (the chart's first point). */
  balance: number;
  /** Ten yearly points. */
  points: ProjectionYear[];
  /** Projected balance at the horizon. */
  endValue: number;
  endText: string;
  /** "by Nov 2036". */
  endLabel: string;
  rangeLow: number;
  rangeHigh: number;
  /** Mean monthly net the projection assumes. */
  monthlySaving: number;
  /** 1, 3 and 5 year facts. */
  milestones: ProjectionMilestone[];
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  confidence: "low" | "normal" | "volatile";
  lowHistory: boolean;
  volatile: boolean;
  /** Caveat under the facts, only when the data is thin, or null. */
  caveat: string | null;
  /** One verdict line: "+1.139,90 € a month, likely 158.215 € to 163.759 €". */
  sentence: string;
}

export function buildProjection(
  transactions: readonly UnifiedTransaction[],
  balance: number,
  today: string = todayIso()
): InsightGate<ProjectionInsight> {
  const txs = [...transactions];
  const cm = getCompleteMonths(txs, { today });
  const currentMonth = monthOf(today);
  const result = calculateBalancePrediction({
    totalBalance: balance,
    monthlyCashFlow: calculateMonthlyFlow(txs, today),
    years: 10,
    currentMonth,
  });
  if (!result.available) {
    return gate(needsMonths(cm.count));
  }
  const p = result.prediction;
  const monthName = monthShortName(currentMonth);
  const points: ProjectionYear[] = p.points.map((pt) => {
    const monthLabel = `${monthName} ${pt.label}`;
    return {
      year: pt.year,
      label: pt.label,
      monthLabel,
      projected: pt.projected,
      lower: pt.lowerBound,
      upper: pt.upperBound,
      tooltip: `${monthLabel}: about ${formatCurrencyWhole(pt.projected)} (likely ${formatCurrencyWhole(pt.lowerBound)} to ${formatCurrencyWhole(pt.upperBound)})`,
    };
  });
  const end = points[points.length - 1];
  const milestones = [1, 3, 5].map((y): ProjectionMilestone => {
    const pt = points[y - 1];
    return {
      year: y,
      label: `In ${plural(y, "year", "years")}`,
      text: formatApproxEuro(pt.projected),
      value: pt.projected,
    };
  });

  const spanLabel = formatMonthSpan(p.monthKeys);
  const volatile = p.confidence === "volatile";
  const lowHistory = p.monthCount < 6;
  let caveat: string | null = null;
  if (volatile) {
    caveat = "Your cash flow varies a lot, so this is a rough guide.";
  } else if (lowHistory) {
    caveat = `Only ${p.monthCount} complete months, so this is a rough guide.`;
  }

  const sentence = `${formatCurrencySigned(p.meanMonthlyNet)} a month, likely ${formatCurrencyWhole(end.lower)} to ${formatCurrencyWhole(end.upper)}.`;

  return {
    status: "ready",
    data: {
      balance,
      points,
      endValue: end.projected,
      endText: formatApproxEuro(end.projected),
      endLabel: `by ${end.monthLabel}`,
      rangeLow: end.lower,
      rangeHigh: end.upper,
      monthlySaving: p.meanMonthlyNet,
      milestones,
      monthsUsed: p.monthKeys,
      monthCount: p.monthCount,
      spanLabel,
      confidence: p.confidence,
      lowHistory,
      volatile,
      caveat,
      sentence,
    },
  };
}

// --- 2. Budget split ---

export const GUIDELINE = { needs: 50, wants: 30, saved: 20 } as const;

export interface BudgetSplitFigure {
  /** Integer percentage shown. */
  percent: number;
  /** Unrounded percentage (bar flex values). */
  exactPercent: number;
  amount: number;
  /** Guideline percentage (50 / 30 / 20). */
  guideline: number;
  /** Rounded percent minus guideline, in pp. */
  diffPp: number;
}

export interface BudgetSplitInsight {
  needs: BudgetSplitFigure;
  wants: BudgetSplitFigure;
  saved: BudgetSplitFigure;
  /** Income over the months used. */
  income: number;
  /** Spending exceeded income. Percentages are then shares of spending. */
  deficitMode: boolean;
  /** Positive amount by which spending exceeded income (0 otherwise). */
  deficitAmount: number;
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  /** One verdict line: "You save 28 %, above the 20 % target." */
  sentence: string;
}

function splitFigure(
  exact: number,
  amount: number,
  guideline: number
): BudgetSplitFigure {
  const percent = Math.round(exact);
  const diffPp = percent - guideline;
  return {
    percent,
    exactPercent: exact,
    amount,
    guideline,
    diffPp,
  };
}

function budgetSentence(saved: number, deficit: number): string {
  if (deficit < 0) {
    return `You spent ${formatCurrency(Math.abs(deficit))} more than you earned.`;
  }
  if (saved === GUIDELINE.saved) {
    return `You save ${saved}\u00a0%, right at the ${GUIDELINE.saved}\u00a0% target.`;
  }
  return saved > GUIDELINE.saved
    ? `You save ${saved}\u00a0%, above the ${GUIDELINE.saved}\u00a0% target.`
    : `You save ${saved}\u00a0%, ${GUIDELINE.saved - saved}\u00a0pp short of the ${GUIDELINE.saved}\u00a0% target.`;
}

export function buildBudgetSplit(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<BudgetSplitInsight> {
  const r = calculateBudgetSplit(transactions, today);
  if (r.monthCount < 1) {
    return gate("Needs 1 complete month.");
  }
  const spanLabel = formatMonthSpan(r.monthsUsed);
  const deficitMode = r.deficit < 0;
  const income = round2(r.needs + r.wants + r.saved + r.deficit);
  const needs = splitFigure(r.needsPercentage, r.needs, GUIDELINE.needs);
  const wants = splitFigure(r.wantsPercentage, r.wants, GUIDELINE.wants);
  const saved = splitFigure(r.savedPercentage, r.saved, GUIDELINE.saved);
  return {
    status: "ready",
    data: {
      needs,
      wants,
      saved,
      income,
      deficitMode,
      deficitAmount: Math.abs(r.deficit),
      monthsUsed: r.monthsUsed,
      monthCount: r.monthCount,
      spanLabel,
      sentence: budgetSentence(saved.percent, r.deficit),
    },
  };
}

// --- 3. Safety net ---

export interface SafetyNetInsight {
  /** Months of cover (unrounded). */
  months: number;
  /** "8,1". */
  monthsText: string;
  status: "low" | "good" | "excellent";
  statusLabel: "Building up" | "Good coverage" | "Excellent coverage";
  statusTone: InsightStatusTone;
  balance: number;
  avgMonthlySpending: number;
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
}

export function buildSafetyNet(
  transactions: readonly UnifiedTransaction[],
  balance: number,
  today: string = todayIso()
): InsightGate<SafetyNetInsight> {
  const r = calculateEmergencyFund(balance, [...transactions], today);
  if (r.monthCount < 1 || r.avgMonthlyExpenses <= 0) {
    return gate("Needs 1 complete month of spending.");
  }
  const status = r.months >= 6 ? "excellent" : r.months >= 3 ? "good" : "low";
  return {
    status: "ready",
    data: {
      months: r.months,
      monthsText: r.months.toFixed(1).replace(".", ","),
      status,
      statusLabel:
        status === "excellent"
          ? "Excellent coverage"
          : status === "good"
            ? "Good coverage"
            : "Building up",
      statusTone:
        status === "excellent"
          ? "positive"
          : status === "good"
            ? "warning"
            : "negative",
      balance,
      avgMonthlySpending: r.avgMonthlyExpenses,
      monthsUsed: r.monthsUsed,
      monthCount: r.monthCount,
      spanLabel: formatMonthSpan(r.monthsUsed),
    },
  };
}

// --- 4. Regular payments ---

export interface RecurringRow {
  payee: string;
  category: Category;
  /** Monthly amount (positive). */
  amount: number;
  /** "31 days". */
  everyText: string;
  /** Amounts stay within ±5 %. */
  isFixed: boolean;
}

export interface RecurringIncome {
  payee: string;
  amount: number;
}

export interface RecurringInsight {
  /** Expense groups, largest first (one row per payee). */
  rows: RecurringRow[];
  groupCount: number;
  /** Sum of the monthly expense groups. */
  monthlyTotal: number;
  avgMonthlyIncome: number;
  /** Share of average monthly income, 0..100 (integer). */
  incomeSharePercent: number;
  /** Category composition (§8.6a grouping). */
  composition: CategoryGroup[];
  /** Regular income groups (never part of the table). */
  income: RecurringIncome[];
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  /** One verdict line: "11 payments take 38 % of your income." */
  sentence: string;
}

function toRow(g: RecurringTransactionGroup): RecurringRow {
  const everyDays = Math.round(g.averageInterval);
  return {
    payee: g.counterparty,
    category: g.category,
    amount: round2(g.monthlyAmount),
    everyText: `${everyDays} days`,
    isFixed: g.isFixed,
  };
}

/** Regular payment groups detected on the complete-months subset. */
export function detectRegularGroups(
  transactions: readonly UnifiedTransaction[],
  months: readonly string[]
): {
  expense: RecurringTransactionGroup[];
  income: RecurringTransactionGroup[];
} {
  const subset = inMonths(transactions, months);
  return {
    expense: detectRecurring(subset, { kind: "expense" }),
    income: detectRecurring(subset, { kind: "income" }),
  };
}

export function buildRecurring(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<RecurringInsight> {
  const cm = getCompleteMonths(transactions, { today });
  if (cm.count < MIN_COMPLETE_MONTHS) {
    return gate(needsMonths(cm.count));
  }
  const { expense, income } = detectRegularGroups(transactions, cm.months);
  if (expense.length === 0) {
    return {
      status: "insufficient",
      title: "No regular payments found yet.",
      description: "",
    };
  }
  const rows = expense.map(toRow);
  const monthlyTotal = round2(sum(rows.map((r) => r.amount)));
  const monthTxs = inMonths(transactions, cm.months);
  const avgMonthlyIncome = round2(
    sum(monthTxs.filter((t) => t.amount > 0).map((t) => t.amount)) / cm.count
  );
  const incomeSharePercent =
    avgMonthlyIncome > 0
      ? Math.round((monthlyTotal / avgMonthlyIncome) * 100)
      : 0;

  const byCategory: Record<string, number> = {};
  for (const r of rows) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + r.amount;
  }
  const grouped = groupCategories(byCategory);

  const incomeRows: RecurringIncome[] = income.map((g) => ({
    payee: g.counterparty,
    amount: round2(g.monthlyAmount),
  }));

  const noun = rows.length === 1 ? "payment takes" : "payments take";
  const sentence = `${rows.length} ${noun} ${incomeSharePercent}\u00a0% of your income.`;

  return {
    status: "ready",
    data: {
      rows,
      groupCount: rows.length,
      monthlyTotal,
      avgMonthlyIncome,
      incomeSharePercent,
      composition: grouped.groups,
      income: incomeRows,
      monthsUsed: cm.months,
      monthCount: cm.count,
      spanLabel: cm.spanLabel,
      sentence,
    },
  };
}

// --- 5. Volatility ---

export interface VolatilityMonth {
  month: string;
  /** "Aug". */
  shortLabel: string;
  /** "August". */
  longLabel: string;
  spending: number;
  /** spending − mean. */
  deviation: number;
  /** Outside the ±1σ band. */
  outside: boolean;
  /** "+434 €". */
  deviationText: string;
  /** "Aug 2026: 3.420,56 €, +434 € vs average". */
  tooltip: string;
}

export interface VolatilityInsight {
  /** Standard deviation of monthly spending ("typical swing"). */
  sigma: number;
  mean: number;
  /** σ / mean, in percent. */
  variationPercent: number;
  months: VolatilityMonth[];
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  /** One verdict line: "Spending varies 9,3 % around its average." */
  sentence: string;
  /** Accessible chart description. */
  ariaLabel: string;
}

function signedWhole(n: number): string {
  const rounded = Math.round(n);
  const body = formatCurrencyWhole(Math.abs(rounded));
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : "±"}${body}`;
}

export function buildVolatility(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<VolatilityInsight> {
  const v = calculateExpenseVolatility([...transactions], today);
  if (v.insufficient) {
    return gate(needsMonths(v.monthsUsed.length));
  }
  const spend = inMonths(transactions, v.monthsUsed).filter(
    (t) => t.amount < 0
  );
  const months: VolatilityMonth[] = v.monthsUsed.map((m) => {
    const spending = round2(
      Math.abs(
        sum(
          spend.filter((t) => monthOf(t.bookingDate) === m).map((t) => t.amount)
        )
      )
    );
    const deviation = spending - v.mean;
    return {
      month: m,
      shortLabel: monthShortName(m),
      longLabel: monthLong(m),
      spending,
      deviation,
      outside: Math.abs(deviation) > v.standardDeviation,
      deviationText: signedWhole(deviation),
      tooltip: `${monthYearLabel(m)}: ${formatCurrency(spending)}, ${signedWhole(deviation)} vs average`,
    };
  });
  const variationPercent =
    v.mean > 0 ? (v.standardDeviation / v.mean) * 100 : 0;
  const sentence = `Spending varies ${formatPercent(variationPercent)} around its average.`;
  const spanLabel = formatMonthSpan(v.monthsUsed);
  return {
    status: "ready",
    data: {
      sigma: v.standardDeviation,
      mean: v.mean,
      variationPercent,
      months,
      monthsUsed: v.monthsUsed,
      monthCount: v.monthCount,
      spanLabel,
      sentence,
      ariaLabel: `Monthly spending compared with the ${formatCurrency(v.mean)} average, ${spanLabel}: ${months
        .map((m) => `${m.longLabel} ${m.deviationText}`)
        .join(", ")}`,
    },
  };
}

// --- 6. Weekday profile ---

export interface WeekdayColumn {
  /** 1 = Monday … 7 = Sunday. */
  isoDay: number;
  label: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  weekend: boolean;
  /** Average spending per day with spending. */
  average: number;
  /** Days with spending. */
  days: number;
  /** "Sat: 127,79 € per day with spending (20 days)". */
  tooltip: string;
}

export interface WeekdayGroupStats {
  days: number;
  /** Average per day with spending. */
  average: number;
}

export interface WeekdayInsight {
  columns: WeekdayColumn[];
  weekday: WeekdayGroupStats;
  weekend: WeekdayGroupStats;
  /** Same figures without regular payments. */
  weekdayWithoutRegular: WeekdayGroupStats;
  weekendWithoutRegular: WeekdayGroupStats;
  /** Weekend vs weekday per day, percent (signed, unrounded). */
  differencePercent: number;
  /** "−21,2 %" */
  differenceText: string;
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  /** One verdict line: "105,27 € a weekend day, 133,57 € a weekday." */
  sentence: string;
  ariaLabel: string;
}

const WEEKDAY_LABELS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

function groupStats(txs: readonly UnifiedTransaction[]): WeekdayGroupStats {
  const dates = new Set<string>();
  let total = 0;
  for (const tx of txs) {
    total += Math.abs(tx.amount);
    dates.add(tx.bookingDate);
  }
  const days = dates.size;
  return { days, average: days > 0 ? total / days : 0 };
}

function pctDiff(weekend: number, weekday: number): number {
  return weekday > 0 ? ((weekend - weekday) / weekday) * 100 : 0;
}

export function buildWeekday(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<WeekdayInsight> {
  const cm = getCompleteMonths(transactions, { today });
  if (cm.count < 1) {
    return gate("Needs 1 complete month.");
  }
  const expenses = inMonths(transactions, cm.months).filter(
    (t) => t.amount < 0
  );
  const { expense: regular } = detectRegularGroups(transactions, cm.months);
  // "Regular" here means fixed payments (rent, bills, subscriptions: amounts
  // within +-5 %), the ones that land on a set day. Variable regulars such as
  // groceries stay in, otherwise the profile would drop everyday spending.
  const regularIds = new Set(
    regular
      .filter((g) => g.isFixed)
      .flatMap((g) => g.transactions.map((t) => t.id))
  );
  const variable = expenses.filter((t) => !regularIds.has(t.id));

  const isWeekend = (t: UnifiedTransaction): boolean => {
    const d = weekdayOf(t.bookingDate);
    return d === 0 || d === 6;
  };

  const columns: WeekdayColumn[] = WEEKDAY_LABELS.map((label, i) => {
    const isoDay = i + 1;
    const dow = isoDay % 7; // Mon=1 … Sat=6, Sun=0
    const s = groupStats(
      expenses.filter((t) => weekdayOf(t.bookingDate) === dow)
    );
    const weekend = isoDay >= 6;
    return {
      isoDay,
      label,
      weekend,
      average: s.average,
      days: s.days,
      tooltip: `${label}: ${formatCurrency(s.average)} per day with spending (${plural(s.days, "day", "days")})`,
    };
  });

  const weekday = groupStats(expenses.filter((t) => !isWeekend(t)));
  const weekend = groupStats(expenses.filter(isWeekend));
  const weekdayVar = groupStats(variable.filter((t) => !isWeekend(t)));
  const weekendVar = groupStats(variable.filter(isWeekend));
  const diff = pctDiff(weekend.average, weekday.average);

  const sentence =
    Math.abs(diff) < 5
      ? "About the same on weekends and weekdays."
      : `${formatCurrency(weekend.average)} a weekend day, ${formatCurrency(weekday.average)} a weekday.`;

  return {
    status: "ready",
    data: {
      columns,
      weekday,
      weekend,
      weekdayWithoutRegular: weekdayVar,
      weekendWithoutRegular: weekendVar,
      differencePercent: diff,
      differenceText: formatPercent(diff, { sign: true }),
      monthsUsed: cm.months,
      monthCount: cm.count,
      spanLabel: cm.spanLabel,
      sentence,
      ariaLabel: `Average spending per day with spending, Monday to Sunday: ${columns
        .map((c) => formatCurrencyWhole(c.average))
        .join(", ")}`,
    },
  };
}

// --- 7. Last 30 days ---

export interface PulseDay {
  date: string;
  /** Spending that day (positive). */
  spend: number;
  /** Income received that day. */
  income: number;
}

export interface PulseIncome {
  date: string;
  amount: number;
}

export interface LastThirtyDaysInsight {
  /** 30 calendar days, oldest first, zero days included. */
  days: PulseDay[];
  /** First and last date of the window. */
  from: string;
  to: string;
  /** "30 Oct to 28 Nov 2026". */
  metaText: string;
  /** Median daily spending over all 30 days. */
  median: number;
  emptyDays: number;
  biggest: { date: string; amount: number } | null;
  incomes: PulseIncome[];
  /** One verdict line: "4 days cost nothing, biggest day 1 Nov, 1.468,06 €." */
  sentence: string;
  ariaLabel: string;
}

export function buildLastThirtyDays(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<LastThirtyDaysInsight> {
  const from = addDays(today, -29);
  const inWindow = transactions.filter(
    (t) => t.bookingDate >= from && t.bookingDate <= today
  );
  if (inWindow.length === 0) {
    return {
      status: "insufficient",
      title: "No bookings in the last 30 days.",
      description: "",
    };
  }
  const days: PulseDay[] = [];
  for (let i = 0; i < 30; i++) {
    const date = addDays(from, i);
    const day = inWindow.filter((t) => t.bookingDate === date);
    days.push({
      date,
      spend: round2(
        Math.abs(sum(day.filter((t) => t.amount < 0).map((t) => t.amount)))
      ),
      income: round2(sum(day.filter((t) => t.amount > 0).map((t) => t.amount))),
    });
  }
  const med = median(days.map((d) => d.spend));
  const emptyDays = days.filter((d) => d.spend === 0).length;

  const top = days.reduce((a, b) => (b.spend > a.spend ? b : a), days[0]);
  const biggest: LastThirtyDaysInsight["biggest"] =
    top.spend > 0 ? { date: top.date, amount: top.spend } : null;

  const incomes: PulseIncome[] = inWindow
    .filter((t) => t.amount > 0)
    .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
    .map((t) => ({ date: t.bookingDate, amount: round2(t.amount) }));

  const zero =
    emptyDays === 0
      ? "No day was free of spending"
      : `${plural(emptyDays, "day", "days")} cost nothing`;
  const sentence = biggest
    ? `${zero}, biggest day ${formatDayMonth(biggest.date)}, ${formatCurrency(biggest.amount)}.`
    : `${zero}.`;

  return {
    status: "ready",
    data: {
      days,
      from,
      to: today,
      metaText: `${formatDayMonth(from)} to ${formatDate(today)}`,
      median: med,
      emptyDays,
      biggest,
      incomes,
      sentence,
      ariaLabel: `Spending per day from ${formatDayMonth(from)} to ${formatDate(today)}.${
        biggest
          ? ` Highest ${formatCurrency(biggest.amount)} on ${formatDayMonth(biggest.date)}`
          : ""
      }${
        incomes.length > 0
          ? `; income on ${listWithAnd(incomes.map((i) => formatDayMonth(i.date)))}`
          : ""
      }`,
    },
  };
}

// --- Basis ---

export function buildBasis(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightsBasis {
  const cm = getCompleteMonths(transactions, { today });
  const spanLabel = cm.spanLabel;
  return {
    months: cm.months,
    monthCount: cm.count,
    spanLabel,
    headerText: spanLabel ? `${spanLabel}, complete months` : "Complete months",
  };
}

// --- Assembly ---

export interface InsightsData {
  /** False when there are no transactions at all (page-level empty state). */
  hasData: boolean;
  /** ISO date the figures were computed for. */
  today: string;
  basis: InsightsBasis;
  projection: InsightGate<ProjectionInsight>;
  budgetSplit: InsightGate<BudgetSplitInsight>;
  safetyNet: InsightGate<SafetyNetInsight>;
  recurring: InsightGate<RecurringInsight>;
  volatility: InsightGate<VolatilityInsight>;
  weekday: InsightGate<WeekdayInsight>;
  lastThirtyDays: InsightGate<LastThirtyDaysInsight>;
}

/**
 * Builds every Insights card from the transactions (internal transfers
 * already excluded) and the current total balance.
 */
export function buildInsights(input: {
  transactions: readonly UnifiedTransaction[];
  balance: number;
  today?: string;
}): InsightsData {
  const today = input.today ?? todayIso();
  const txs = input.transactions;
  return {
    hasData: txs.length > 0,
    today,
    basis: buildBasis(txs, today),
    projection: buildProjection(txs, input.balance, today),
    budgetSplit: buildBudgetSplit(txs, today),
    safetyNet: buildSafetyNet(txs, input.balance, today),
    recurring: buildRecurring(txs, today),
    volatility: buildVolatility(txs, today),
    weekday: buildWeekday(txs, today),
    lastThirtyDays: buildLastThirtyDays(txs, today),
  };
}
