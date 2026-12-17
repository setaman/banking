/**
 * W02 stats-core check. Run: npx --yes tsx scripts/checks/stats-core.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { computeChange } from "@/lib/stats/change-indicator";
import {
  categoryBgClass,
  categoryColorVar,
  categorySlot,
} from "@/lib/stats/category-colors";
import { groupCategories, spendByCategory } from "@/lib/stats/category-groups";
import {
  calculateBalancePrediction,
  calculateBudgetSplit,
  calculateEmergencyFund,
  calculateExpenseVolatility,
  calculateMonthlyAverages,
  calculateMonthlyFlow,
} from "@/lib/stats/calculations";
import {
  getCompleteMonths,
  getCompleteMonthsInRange,
} from "@/lib/stats/complete-months";
import {
  formatApproxEuro,
  formatCurrency,
  formatDate,
  formatDayMonth,
  formatDurationMs,
  formatPercent,
  formatPp,
  splitMoney,
} from "@/lib/format";

import { TODAY, expectEqual, finish, transactions } from "./fixture";

const NB = " ";
const M = "−";
const eur = (n: number): string => formatCurrency(n);

// --- complete months ---
const cm = getCompleteMonths(transactions, { today: TODAY });
expectEqual("months", cm.months, [
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
]);
expectEqual("count", cm.count, 5);
expectEqual("spanLabel", cm.spanLabel, "Jun to Oct 2026");
expectEqual("countLabel", cm.countLabel, "5-month avg");
expectEqual("current", cm.current, { month: "2026-11", label: "Nov so far" });
expectEqual(
  "endMonth Aug",
  getCompleteMonths(transactions, { today: TODAY, endMonth: "2026-08" }).months,
  ["2026-06", "2026-07", "2026-08"]
);
expectEqual(
  "max 2",
  getCompleteMonths(transactions, { today: TODAY, max: 2 }).months,
  ["2026-09", "2026-10"]
);
expectEqual(
  "range Jul-Sep",
  getCompleteMonthsInRange(transactions, "2026-07-01", "2026-09-30", TODAY),
  ["2026-07", "2026-08", "2026-09"]
);

// --- averages ---
const avg = calculateMonthlyAverages({
  totalIncome: 0,
  totalExpenses: 0,
  netCashFlow: 0,
  transactions,
  today: TODAY,
});
expectEqual("avg income", eur(avg.avgMonthlyIncome), "4.000,37" + NB + "€");
expectEqual("avg spending", eur(avg.avgMonthlyExpenses), "3.116,57" + NB + "€");
expectEqual("avg net", avg.avgMonthlyNet, 883.8);
expectEqual("avg monthCount", avg.monthCount, 5);

const flows = calculateMonthlyFlow(transactions, TODAY);
const byMonth = Object.fromEntries(flows.map((f) => [f.month, f]));
expectEqual(
  "May/Nov flagged incomplete",
  [byMonth["2026-05"].complete, byMonth["2026-11"].complete],
  [false, false]
);

const fund = calculateEmergencyFund(23069.81, transactions, TODAY);
expectEqual("safety net months", fund.months.toFixed(1), "7.4");
expectEqual("safety net monthCount", fund.monthCount, 5);

const vol = calculateExpenseVolatility(transactions, TODAY);
expectEqual("volatility monthCount", vol.monthCount, 5);
expectEqual("volatility mean", Math.round(vol.mean * 100) / 100, 3116.57);

const split = calculateBudgetSplit(transactions, TODAY);
expectEqual("split needs", split.needs, 11906.61);
expectEqual("split wants", split.wants, 3676.24);
expectEqual("split saved", split.saved, 4418.99);
expectEqual(
  "split income",
  Math.round((split.needs + split.wants + split.saved) * 100) / 100,
  20001.84
);

const pred = calculateBalancePrediction({
  totalBalance: 23069.81,
  monthlyCashFlow: flows,
  years: 10,
  currentMonth: "2026-11",
});
if (pred.available) {
  expectEqual("prediction months", pred.prediction.monthKeys.length, 5);
  expectEqual(
    "prediction 2027",
    formatApproxEuro(pred.prediction.points[0].projected),
    "~33.675" + NB + "€"
  );
  expectEqual(
    "prediction 2036",
    formatApproxEuro(pred.prediction.points[9].projected),
    "~129.126" + NB + "€"
  );
} else {
  expectEqual("prediction available", false, true);
}

// --- November indicators vs October ---
const nov = byMonth["2026-11"];
const oct = byMonth["2026-10"];
const chg = (
  c: number,
  p: number,
  kind: "amount" | "rate",
  goodWhen: "up" | "down"
) =>
  computeChange({ current: c, previous: p, kind, goodWhen, vsLabel: "vs Oct" });
expectEqual(
  "income",
  chg(nov.income, oct.income, "amount", "up")?.text,
  "+2,7" + NB + "%"
);
expectEqual(
  "expenses",
  chg(nov.expenses, oct.expenses, "amount", "down")?.text,
  M + "12,9" + NB + "%"
);
expectEqual(
  "expenses tone",
  chg(nov.expenses, oct.expenses, "amount", "down")?.tone,
  "positive"
);
expectEqual(
  "net",
  chg(nov.net, oct.net, "amount", "up")?.text,
  "+82,0" + NB + "%"
);
const rate = (f: { income: number; net: number }): number =>
  (f.net / f.income) * 100;
const e2i = (f: { income: number; expenses: number }): number =>
  (f.expenses / f.income) * 100;
expectEqual(
  "savings rate",
  chg(rate(nov), rate(oct), "rate", "up")?.text,
  "+12,7" + NB + "pp"
);
expectEqual("savings rate now", formatPercent(rate(nov)), "29,1" + NB + "%");
expectEqual(
  "expense-to-income",
  chg(e2i(nov), e2i(oct), "rate", "down")?.text,
  M + "12,7" + NB + "pp"
);
expectEqual("e2i now", formatPercent(e2i(nov)), "70,9" + NB + "%");

// --- section 5.4 edge rows ---
const edge = (c: number | null, p: number | null) =>
  computeChange({
    current: c,
    previous: p,
    kind: "amount",
    goodWhen: "up",
    vsLabel: "vs Oct",
  });
expectEqual(
  "edge previous 50",
  [edge(1086, 50)?.text, edge(1086, 50)?.mode],
  ["+1.036" + NB + "€", "abs"]
);
expectEqual(
  "edge sign flip",
  [edge(-300, 500)?.text, edge(-300, 500)?.mode],
  [M + "800" + NB + "€", "abs"]
);
expectEqual(
  "edge 1500 %",
  [edge(1600, 100)?.text, edge(1600, 100)?.mode],
  ["+1.500" + NB + "€", "abs"]
);
expectEqual(
  "edge < 0,05",
  [
    edge(1000.4, 1000)?.text,
    edge(1000.4, 1000)?.mode,
    edge(1000.4, 1000)?.tone,
  ],
  ["±0,0" + NB + "%", "flat", "muted"]
);
expectEqual("edge no previous", edge(100, null), null);
expectEqual("edge normal", edge(1030, 1000)?.text, "+3,0" + NB + "%");
expectEqual("edge ±999 stays pct", edge(10990, 1000)?.mode, "pct");

// --- category groups (Nov) ---
const novTxs = transactions.filter((t) => t.bookingDate.startsWith("2026-11"));
const grouped = groupCategories(spendByCategory(novTxs));
expectEqual(
  "nov groups",
  grouped.groups.map((g) => `${g.label} ${g.amount.toFixed(2)}`),
  [
    "Rent 950.00",
    "Groceries 869.62",
    "Bills 351.23",
    "Dining 301.92",
    "Transport 204.66",
    "Shopping 69.80",
    "Other 142.39",
  ]
);
const other = grouped.groups[grouped.groups.length - 1];
expectEqual("other last", other.key, "other");
expectEqual(
  "other includes",
  other.includes.map((i) => `${i.category} ${i.amount.toFixed(2)}`),
  ["Healthcare 29.99", "Entertainment 23.98"]
);
expectEqual("nov total", grouped.total, 2889.62);
expectEqual(
  "max 10 groups",
  groupCategories({
    A: 10,
    B: 10,
    C: 10,
    D: 10,
    E: 10,
    F: 10,
    G: 10,
    H: 10,
    I: 10,
    J: 10,
    K: 10,
    L: 10,
  }).groups.length,
  10
);

// --- colours ---
expectEqual("slot Groceries", categorySlot("Groceries"), "1");
expectEqual("slot Subscriptions", categorySlot("Subscriptions"), "10");
expectEqual("var Other", categoryColorVar("Other"), "var(--bk-cat-other)");
expectEqual("var Income", categoryColorVar("Income"), "var(--bk-cat-income)");
expectEqual("bg Rent", categoryBgClass("Rent"), "bg-cat-2");
expectEqual("unknown -> other", categoryBgClass("Nope"), "bg-cat-other");

// --- formatting ---
expectEqual("formatPercent(25.7)", formatPercent(25.7), "25,7" + NB + "%");
expectEqual(
  "formatPercent sign",
  formatPercent(3, { sign: true }),
  "+3,0" + NB + "%"
);
expectEqual(
  "formatPercent neg",
  formatPercent(-0.54, { sign: true }),
  M + "0,5" + NB + "%"
);
expectEqual("formatPp", formatPp(-1.3), M + "1,3" + NB + "pp");
expectEqual("formatDate", formatDate("2026-11-28"), "28 Nov 2026");
expectEqual("formatDayMonth", formatDayMonth("2026-11-28"), "28 Nov");
expectEqual(
  "formatApproxEuro",
  formatApproxEuro(37877.4),
  "~37.877" + NB + "€"
);
expectEqual("splitMoney", splitMoney(24198.06), {
  integer: "24.198",
  fraction: ",06" + NB + "€",
});
expectEqual("splitMoney neg", splitMoney(-1096.84).integer, M + "1.096");
expectEqual("formatDurationMs", formatDurationMs(4100), "4,1" + NB + "s");

finish("stats-core");
