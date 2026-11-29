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
  formatPp,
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
  monthEnd,
  monthOf,
  monthShortName,
  monthStart,
  nextMonth,
  todayIso,
} from "./complete-months";
import {
  classifyTransaction,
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
  /** Complete months available today. */
  monthCount: number;
  /** Complete months the card needs. */
  needed: number;
  /** "early February 2027": when the card will appear, or null if unknown. */
  availableFrom: string | null;
  /** Panel-level empty-state copy (§9.2 States). */
  title: string;
  description: string;
}

export interface InsightsBasis {
  /** Complete months used, `YYYY-MM`, chronological. */
  months: string[];
  monthCount: number;
  /** "Jun to Oct 2026". */
  spanLabel: string;
  /** Header text: "Based on Jun to Oct 2026, all accounts". */
  headerText: string;
  /** Footer: "Insights use complete months only. May 2026 (4 days of data) …". */
  footer: string;
  /** Months left out, e.g. ["May 2026 (4 days of data)", "November so far"]. */
  leftOut: string[];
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

function addMonths(month: string, n: number): string {
  let m = month;
  for (let i = 0; i < n; i++) m = nextMonth(m);
  return m;
}

function prevMonth(month: string): string {
  const y = Number(month.substring(0, 4));
  const m = Number(month.substring(5, 7));
  return m === 1
    ? `${y - 1}-12`
    : `${String(y).padStart(4, "0")}-${String(m - 1).padStart(2, "0")}`;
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

function categoryOf(tx: UnifiedTransaction): Category {
  return (tx.category ??
    classifyTransaction(tx.description, tx.counterparty)) as Category;
}

function inMonths(
  txs: readonly UnifiedTransaction[],
  months: readonly string[]
): UnifiedTransaction[] {
  const set = new Set(months);
  return txs.filter((tx) => set.has(monthOf(tx.bookingDate)));
}

/** "early February 2027": when `needed` complete months will exist. */
function availableFromLabel(
  months: readonly string[],
  currentMonth: string,
  needed: number
): string {
  const last = months.length > 0 ? months[months.length - 1] : null;
  const base = last ?? prevMonth(currentMonth);
  const missing = Math.max(0, needed - months.length);
  const target = addMonths(base, missing + 1);
  return `early ${monthLong(target)} ${target.substring(0, 4)}`;
}

function gate(
  months: readonly string[],
  currentMonth: string,
  needed: number,
  copy: (have: number, availableFrom: string) => [string, string]
): InsightInsufficient {
  const availableFrom = availableFromLabel(months, currentMonth, needed);
  const [title, description] = copy(months.length, availableFrom);
  return {
    status: "insufficient",
    monthCount: months.length,
    needed,
    availableFrom,
    title,
    description,
  };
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
  /** Caveat under the facts, or null. */
  caveat: string | null;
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
    return gate(cm.months, currentMonth, MIN_COMPLETE_MONTHS, (have, from) => [
      "Not enough history yet",
      `The projection needs ${MIN_COMPLETE_MONTHS} complete months of income and spending. You have ${have} so far, so it appears in ${from}.`,
    ]);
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
      label: `${pt.monthLabel}, in ${plural(y, "year", "years")}`,
      text: formatApproxEuro(pt.projected),
      value: pt.projected,
    };
  });

  const spanLabel = formatMonthSpan(p.monthKeys);
  const volatile = p.confidence === "volatile";
  const lowHistory = p.monthCount < 6;
  let caveat: string | null = null;
  if (volatile) {
    caveat =
      "Your monthly cash flow varies a lot, so treat this as a rough guide.";
  } else if (lowHistory) {
    caveat = `Based on ${p.monthCount} complete months, so treat it as a rough guide. It sharpens as your history grows.`;
  }

  const range = `between ${formatCurrencyWhole(end.lower)} and ${formatCurrencyWhole(end.upper)} in ten years`;
  const sentence =
    p.meanMonthlyNet >= 0
      ? `If you keep saving ${formatCurrencySigned(p.meanMonthlyNet)} a month, your average from ${spanLabel}, you would likely have ${range}.`
      : `If you keep spending ${formatCurrency(Math.abs(p.meanMonthlyNet))} more than you earn each month, your average from ${spanLabel}, you would likely have ${range}.`;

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
  /** "+4 pp vs 50 % guideline" ("vs 20 % target" for saved). */
  vsText: string;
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
  /** "Share of 20.632,42 € income, Jun to Oct 2026". */
  basisText: string;
  /** Single coaching line (§9.2). */
  sentence: string;
}

function splitFigure(
  exact: number,
  amount: number,
  guideline: number,
  kind: "guideline" | "target"
): BudgetSplitFigure {
  const percent = Math.round(exact);
  const diffPp = percent - guideline;
  return {
    percent,
    exactPercent: exact,
    amount,
    guideline,
    diffPp,
    vsText: `${formatPp(diffPp).replace(/ pp$/, " pp")} vs ${guideline}\u00a0% ${kind}`,
  };
}

function budgetSentence(
  needs: number,
  wants: number,
  saved: number,
  deficit: number
): string {
  if (deficit < 0) {
    return `You spent ${formatCurrency(Math.abs(deficit))} more than you earned. Needs make up ${needs}\u00a0% of your spending and wants ${wants}\u00a0%.`;
  }
  const needsPhrase =
    needs - GUIDELINE.needs >= 8
      ? `well over the ${GUIDELINE.needs}\u00a0% guideline`
      : needs - GUIDELINE.needs >= 1
        ? `a little over the ${GUIDELINE.needs}\u00a0% guideline`
        : needs - GUIDELINE.needs <= -1
          ? `under the ${GUIDELINE.needs}\u00a0% guideline`
          : `right at the ${GUIDELINE.needs}\u00a0% guideline`;
  const wantsClause =
    wants - GUIDELINE.wants <= -8
      ? `while wants stay well below ${GUIDELINE.wants}\u00a0%`
      : wants - GUIDELINE.wants >= 3
        ? `while wants run above the ${GUIDELINE.wants}\u00a0% guideline`
        : `while wants are close to ${GUIDELINE.wants}\u00a0%`;
  if (saved >= GUIDELINE.saved) {
    const target = saved === GUIDELINE.saved ? "right at" : `above`;
    return `You save ${saved}\u00a0% of your income, ${target} the ${GUIDELINE.saved}\u00a0% target. Needs such as rent, bills and groceries take ${needs}\u00a0%, ${needsPhrase}, ${wantsClause}.`;
  }
  // Target missed: name the largest gap.
  const gaps: { name: string; pp: number }[] = [
    { name: "needs", pp: needs - GUIDELINE.needs },
    { name: "wants", pp: wants - GUIDELINE.wants },
  ];
  const biggest = gaps.sort((a, b) => b.pp - a.pp)[0];
  const lead = `You save ${saved}\u00a0% of your income, ${GUIDELINE.saved - saved}\u00a0pp short of the ${GUIDELINE.saved}\u00a0% target.`;
  return biggest.pp > 0
    ? `${lead} The largest gap is ${biggest.name}, at ${biggest.name === "needs" ? needs : wants}\u00a0% against a ${biggest.name === "needs" ? GUIDELINE.needs : GUIDELINE.wants}\u00a0% guideline.`
    : `${lead} Needs and wants are both within their guidelines, so the gap is in what is left over.`;
}

export function buildBudgetSplit(
  transactions: readonly UnifiedTransaction[],
  today: string = todayIso()
): InsightGate<BudgetSplitInsight> {
  const r = calculateBudgetSplit(transactions, today);
  if (r.monthCount < 1) {
    return gate(r.monthsUsed, monthOf(today), 1, (_have, from) => [
      "Not enough history yet",
      `The split needs 1 complete month. It appears in ${from}.`,
    ]);
  }
  const spanLabel = formatMonthSpan(r.monthsUsed);
  const deficitMode = r.deficit < 0;
  const income = round2(r.needs + r.wants + r.saved + r.deficit);
  const needs = splitFigure(
    r.needsPercentage,
    r.needs,
    GUIDELINE.needs,
    "guideline"
  );
  const wants = splitFigure(
    r.wantsPercentage,
    r.wants,
    GUIDELINE.wants,
    "guideline"
  );
  const saved = splitFigure(
    r.savedPercentage,
    r.saved,
    GUIDELINE.saved,
    "target"
  );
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
      basisText: deficitMode
        ? `Share of ${formatCurrency(r.needs + r.wants)} spending, ${spanLabel}`
        : `Share of ${formatCurrency(income)} income, ${spanLabel}`,
      sentence: budgetSentence(
        needs.percent,
        wants.percent,
        saved.percent,
        r.deficit
      ),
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
  sentence: string;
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
    return gate(r.monthsUsed, monthOf(today), 1, (_have, from) => [
      "Not enough history yet",
      `The safety net needs 1 complete month of spending. It appears in ${from}.`,
    ]);
  }
  const status = r.months >= 6 ? "excellent" : r.months >= 3 ? "good" : "low";
  const whole = Math.round(r.months);
  const monthsPhrase = `${whole} ${whole === 1 ? "month" : "months"}`;
  const sentence =
    status === "excellent"
      ? `Your balance would cover ${monthsPhrase} of your usual spending. Six months or more counts as excellent.`
      : status === "good"
        ? `Your balance would cover ${monthsPhrase} of your usual spending. Three months is a good start, six or more counts as excellent.`
        : `Your balance would cover ${monthsPhrase} of your usual spending. Three months or more counts as good coverage.`;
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
      sentence,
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
  /** Average interval in whole days. */
  everyDays: number;
  /** Number of bookings. */
  seen: number;
  /** "31 days". */
  everyText: string;
  /** "6 times". */
  seenText: string;
  /** Amounts stay within ±5 %. */
  isFixed: boolean;
}

export interface RecurringIncome {
  payee: string;
  amount: number;
  everyDays: number;
  seen: number;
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
  /** Largest group: its payee, category and share of the monthly total. */
  largest: { payee: string; category: Category; sharePercent: number } | null;
  /** Category composition (§8.6a grouping). */
  composition: CategoryGroup[];
  /** "Other includes Healthcare 29,99 €, Entertainment 23,98 €." or null. */
  otherNote: string | null;
  /** Regular income groups (never part of the table). */
  income: RecurringIncome[];
  /** "Also regular: income from TechCorp GmbH, +4.070,34 € every 31 days, seen 5 times." parts. */
  incomeNote: string | null;
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
  /** "Detected from Jun to Oct 2026". */
  basisText: string;
  sentence: string;
}

function toRow(g: RecurringTransactionGroup): RecurringRow {
  const everyDays = Math.round(g.averageInterval);
  return {
    payee: g.counterparty,
    category: g.category,
    amount: round2(g.monthlyAmount),
    everyDays,
    seen: g.occurrences,
    everyText: `${everyDays} days`,
    seenText: `${g.occurrences} times`,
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
    return gate(
      cm.months,
      monthOf(today),
      MIN_COMPLETE_MONTHS,
      (have, from) => [
        "Not enough history yet",
        `Regular payments need ${MIN_COMPLETE_MONTHS} complete months to detect. You have ${have} so far, so they appear in ${from}.`,
      ]
    );
  }
  const { expense, income } = detectRegularGroups(transactions, cm.months);
  if (expense.length === 0) {
    return {
      status: "insufficient",
      monthCount: cm.count,
      needed: MIN_COMPLETE_MONTHS,
      availableFrom: null,
      title: "No regular payments found yet",
      description:
        "A payment counts as regular once it shows up 3 times, about a month apart, with a similar amount.",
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
  const top = rows[0];
  const largest = {
    payee: top.payee,
    category: top.category,
    sharePercent:
      monthlyTotal > 0 ? Math.round((top.amount / monthlyTotal) * 100) : 0,
  };

  const byCategory: Record<string, number> = {};
  for (const r of rows) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + r.amount;
  }
  const grouped = groupCategories(byCategory);
  const other = grouped.groups.find((g) => g.key === "other");
  const otherNote =
    other && other.includes.length > 0
      ? `Other includes ${other.includes
          .map((i) => `${i.category} ${formatCurrency(i.amount)}`)
          .join(", ")}.`
      : null;

  const incomeRows: RecurringIncome[] = income.map((g) => ({
    payee: g.counterparty,
    amount: round2(g.monthlyAmount),
    everyDays: Math.round(g.averageInterval),
    seen: g.occurrences,
  }));
  const incomeNote =
    incomeRows.length === 0
      ? null
      : `Also regular: income from ${listWithAnd(
          incomeRows.map(
            (i) =>
              `${i.payee}, ${formatCurrencySigned(i.amount)} every ${i.everyDays} days, seen ${i.seen} times`
          )
        )}.`;

  const spanLabel = cm.spanLabel;
  const noun =
    rows.length === 1 ? "regular payment takes" : "regular payments take";
  const sentence =
    `${rows.length} ${noun} ${incomeSharePercent}\u00a0% of your average monthly income of ${formatCurrency(avgMonthlyIncome)}. ` +
    `${largest.category} is ${largest.sharePercent}\u00a0% of them.`;

  return {
    status: "ready",
    data: {
      rows,
      groupCount: rows.length,
      monthlyTotal,
      avgMonthlyIncome,
      incomeSharePercent,
      largest,
      composition: grouped.groups,
      otherNote,
      income: incomeRows,
      incomeNote,
      monthsUsed: cm.months,
      monthCount: cm.count,
      spanLabel,
      basisText: `Detected from ${spanLabel}`,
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
  outsideMonths: VolatilityMonth[];
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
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
    return gate(v.monthsUsed, monthOf(today), MIN_COMPLETE_MONTHS, (have) => [
      `Needs ${MIN_COMPLETE_MONTHS} complete months`,
      `You have ${have} so far. Steadiness shows once there are a few months to compare.`,
    ]);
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
  const outsideMonths = months.filter((m) => m.outside);
  const variationPercent =
    v.mean > 0 ? (v.standardDeviation / v.mean) * 100 : 0;
  const outsideText =
    outsideMonths.length === 0
      ? "No month fell outside that range."
      : `${listWithAnd(outsideMonths.map((m) => `${m.longLabel} (${m.deviationText})`))} fell outside that range.`;
  const sentence = `Most months land within ${formatCurrencyWhole(v.standardDeviation)} of your ${formatCurrency(v.mean)} average, a variation of ${formatPercent(variationPercent)}. ${outsideText}`;
  const spanLabel = formatMonthSpan(v.monthsUsed);
  return {
    status: "ready",
    data: {
      sigma: v.standardDeviation,
      mean: v.mean,
      variationPercent,
      months,
      outsideMonths,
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
  total: number;
  /** "Sat: 127,79 € per day with spending (20 days)". */
  tooltip: string;
}

export interface WeekdayGroupStats {
  total: number;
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
  /** Same for the figures without regular payments. */
  differenceWithoutRegularPercent: number;
  monthsUsed: string[];
  monthCount: number;
  spanLabel: string;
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

function groupStats(
  txs: readonly UnifiedTransaction[]
): WeekdayGroupStats & { dates: Set<string> } {
  const dates = new Set<string>();
  let total = 0;
  for (const tx of txs) {
    total += Math.abs(tx.amount);
    dates.add(tx.bookingDate);
  }
  const days = dates.size;
  return {
    total: round2(total),
    days,
    average: days > 0 ? total / days : 0,
    dates,
  };
}

function strip(
  s: WeekdayGroupStats & { dates: Set<string> }
): WeekdayGroupStats {
  return { total: s.total, days: s.days, average: s.average };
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
    return gate(cm.months, monthOf(today), 1, (_h, from) => [
      "Not enough history yet",
      `The weekday profile needs 1 complete month. It appears in ${from}.`,
    ]);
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
      total: s.total,
      tooltip: `${label}: ${formatCurrency(s.average)} per day with spending (${plural(s.days, "day", "days")})`,
    };
  });

  const weekday = groupStats(expenses.filter((t) => !isWeekend(t)));
  const weekend = groupStats(expenses.filter(isWeekend));
  const weekdayVar = groupStats(variable.filter((t) => !isWeekend(t)));
  const weekendVar = groupStats(variable.filter(isWeekend));
  const diff = pctDiff(weekend.average, weekday.average);
  const diffVar = pctDiff(weekendVar.average, weekdayVar.average);

  const base = `A weekend day with spending costs ${formatCurrency(weekend.average)}, a weekday ${formatCurrency(weekday.average)}.`;
  let tail: string;
  if (Math.abs(diff) < 5) {
    tail = " Your spending is about the same on both.";
  } else if (Math.abs(diffVar) < 5) {
    tail =
      diff < 0
        ? " That is mostly rent and bills falling on a weekday; without regular payments it is even."
        : " That is mostly rent and bills falling on a weekend; without regular payments it is even.";
  } else {
    tail = ` The gap stays at ${formatPercent(Math.abs(diffVar))} even without regular payments.`;
  }

  return {
    status: "ready",
    data: {
      columns,
      weekday: strip(weekday),
      weekend: strip(weekend),
      weekdayWithoutRegular: strip(weekdayVar),
      weekendWithoutRegular: strip(weekendVar),
      differencePercent: diff,
      differenceText: formatPercent(diff, { sign: true }),
      differenceWithoutRegularPercent: diffVar,
      monthsUsed: cm.months,
      monthCount: cm.count,
      spanLabel: cm.spanLabel,
      sentence: base + tail,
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

export interface PulseBooking {
  counterparty: string;
  category: Category;
  amount: number;
}

export interface PulseIncome {
  date: string;
  amount: number;
  payer: string;
  /** "1 Nov, TechCorp GmbH". */
  text: string;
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
  biggest: {
    date: string;
    amount: number;
    bookings: PulseBooking[];
    /** Lower-case category names, largest first, e.g. ["rent", "bills"]. */
    categories: string[];
    /** "1 Nov, rent, bills and subscriptions". */
    text: string;
  } | null;
  /** Biggest day exceeds 3x the median: the chart breaks its column. */
  hasOutlier: boolean;
  incomes: PulseIncome[];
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
      monthCount: 0,
      needed: 0,
      availableFrom: null,
      title: "No bookings in the last 30 days",
      description: "Sync your accounts to see how the last 30 days looked.",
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
  let biggest: LastThirtyDaysInsight["biggest"] = null;
  if (top.spend > 0) {
    const bookings: PulseBooking[] = inWindow
      .filter((t) => t.bookingDate === top.date && t.amount < 0)
      .map((t) => ({
        counterparty: t.counterparty,
        category: categoryOf(t),
        amount: round2(Math.abs(t.amount)),
      }))
      .sort((a, b) => b.amount - a.amount);
    const byCat = new Map<string, number>();
    for (const b of bookings)
      byCat.set(b.category, (byCat.get(b.category) ?? 0) + b.amount);
    const categories = [...byCat.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c]) => c.toLowerCase());
    biggest = {
      date: top.date,
      amount: top.spend,
      bookings,
      categories,
      text: `${formatDayMonth(top.date)}, ${listWithAnd(categories)}`,
    };
  }
  const hasOutlier = top.spend > 0 && med > 0 ? top.spend > med * 3 : false;

  const incomes: PulseIncome[] = inWindow
    .filter((t) => t.amount > 0)
    .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
    .map((t) => ({
      date: t.bookingDate,
      amount: round2(t.amount),
      payer: t.counterparty,
      text: `${formatDayMonth(t.bookingDate)}, ${t.counterparty}`,
    }));

  const median_ = formatCurrencyWhole(med);
  const zero =
    emptyDays === 0
      ? "no day was free of spending"
      : `${plural(emptyDays, "day", "days")} cost nothing`;
  let outlier = "";
  if (biggest && hasOutlier) {
    const dom = Number(biggest.date.substring(8, 10));
    outlier =
      dom === 1 && biggest.categories.length > 1
        ? ` The 1st of the month stands out, when ${listWithAnd(biggest.categories)} go out together.`
        : ` ${formatDayMonth(biggest.date)} stands out at ${formatCurrency(biggest.amount)}.`;
  }
  const sentence = `Half your days cost less than ${median_}, and ${zero}.${outlier}`;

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
      hasOutlier,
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
  const leftOut: string[] = [];

  let first: string | null = null;
  for (const t of transactions) {
    if (first === null || t.bookingDate < first) first = t.bookingDate;
  }
  if (first) {
    const m = monthOf(first);
    if (first > monthStart(m) && monthEnd(m) < today) {
      const lastDay = Number(monthEnd(m).substring(8, 10));
      const days = lastDay - Number(first.substring(8, 10)) + 1;
      leftOut.push(
        `${monthYearLabel(m)} (${plural(days, "day", "days")} of data)`
      );
    }
  }
  if (cm.current) leftOut.push(`${monthLong(cm.current.month)} so far`);

  const footer =
    leftOut.length > 0
      ? `Insights use complete months only. ${listWithAnd(leftOut)} ${leftOut.length === 1 ? "is" : "are"} left out.`
      : "Insights use complete months only.";

  return {
    months: cm.months,
    monthCount: cm.count,
    spanLabel,
    headerText: spanLabel
      ? `Based on ${spanLabel}, all accounts`
      : "Based on all accounts",
    footer,
    leftOut,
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
