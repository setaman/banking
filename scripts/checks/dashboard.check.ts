/**
 * W07 dashboard-data check. Run: npx --yes tsx scripts/checks/dashboard.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { UnifiedTransaction } from "@/lib/banking/types";
import { buildDashboardData, previousPeriod } from "@/lib/stats/dashboard";
import { formatCurrency } from "@/lib/format";

import { TODAY, expectEqual, finish, transactions } from "./fixture";

interface DemoDb {
  accounts: { id: string; name: string; type: string }[];
  balances: { accountId: string; amount: number; fetchedAt: string }[];
  transactions: UnifiedTransaction[];
}

const db = JSON.parse(
  readFileSync(resolve(process.cwd(), "data/db-demo.json"), "utf8")
) as DemoDb;

const latest = new Map<string, number>();
const latestAt = new Map<string, string>();
for (const b of db.balances) {
  if (!latestAt.has(b.accountId) || b.fetchedAt > latestAt.get(b.accountId)!) {
    latestAt.set(b.accountId, b.fetchedAt);
    latest.set(b.accountId, b.amount);
  }
}
const accounts = db.accounts.map((a) => ({
  id: a.id,
  name: a.name,
  type: a.type,
  balance: latest.get(a.id) ?? 0,
}));

const eur = (n: number): string => formatCurrency(n);
const NB = "\u00a0";
const M = "−";

const nov = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-11-01",
  endDate: "2026-11-30",
  today: TODAY,
});

// Balance and month ends
expectEqual("total balance", eur(nov.hero.total), `24.198,06${NB}€`);
expectEqual(
  "month-end totals Jun..Nov",
  nov.hero.monthEnds.map((m) => m.total),
  [18808.14, 19780.2, 20604.87, 22074.56, 23101.22, 24198.06]
);
expectEqual(
  "month-end labels",
  nov.hero.monthEnds.map((m) => m.label),
  ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]
);
const last = nov.hero.monthEnds[5].byAccount;
expectEqual("Girokonto", last["demo_checking"], 11698.06);
expectEqual("Tagesgeldkonto", last["demo_savings"], 12500);
expectEqual(
  "Girokonto month-ends",
  nov.hero.monthEnds.map((m) => m.byAccount["demo_checking"]),
  [6308.14, 7280.2, 8104.87, 9574.56, 10601.22, 11698.06]
);
expectEqual("hero vs 31 Oct", nov.hero.vsPrevMonthEnd?.amount, 1096.84);
expectEqual(
  "hero vs 31 Oct pct",
  nov.hero.vsPrevMonthEnd?.pct?.toFixed(1),
  "4.7"
);
expectEqual("hero vs date", nov.hero.vsPrevMonthEnd?.dateLabel, "31 Oct 2026");
expectEqual("hero since 30 Jun", nov.hero.sinceStart?.amount, 5389.92);
expectEqual("hero since date", nov.hero.sinceStart?.dateLabel, "30 Jun 2026");

// Stat sparklines
expectEqual(
  "income Jun..Nov",
  nov.sparkMonths.map((m) => m.income),
  [4177.68, 3866.46, 4245.23, 4132.19, 4210.86, 4263.89]
);
expectEqual(
  "spending Jun..Nov",
  nov.sparkMonths.map((m) => m.expenses),
  [2771.24, 2894.4, 3420.56, 2662.5, 3184.2, 3167.05]
);
expectEqual(
  "net Jun..Nov",
  nov.sparkMonths.map((m) => m.net),
  [1406.44, 972.06, 824.67, 1469.69, 1026.66, 1096.84]
);
expectEqual(
  "incomplete flags",
  nov.sparkMonths.map((m) => m.incomplete),
  [false, false, false, false, false, true]
);

// Nov stats and indicators
expectEqual("Nov income", nov.periodStats.income, 4263.89);
expectEqual("Nov expenses", nov.periodStats.expenses, 3167.05);
expectEqual("Nov net", nov.periodStats.net, 1096.84);
expectEqual(
  "Nov savings rate",
  nov.periodStats.savingsRate?.toFixed(1),
  "25.7"
);
expectEqual(
  "Nov expense-to-income",
  nov.periodStats.expenseToIncome?.toFixed(1),
  "74.3"
);
// Nov is the current, incomplete month (today is 28 Nov): it compares with the
// same span of October (1-28 Oct), not with all of October.
const DASH = "\u2013";
expectEqual(
  "income change",
  nov.changes.income?.label,
  `+1,3${NB}% vs 1${DASH}28 Oct`
);
expectEqual(
  "expenses change",
  nov.changes.expenses?.label,
  `+3,8${NB}% vs 1${DASH}28 Oct`
);
expectEqual(
  "net change",
  nov.changes.net?.label,
  `${M}5,5${NB}% vs 1${DASH}28 Oct`
);
expectEqual(
  "savings-rate change",
  nov.changes.savingsRate?.label,
  `${M}1,8${NB}pp vs 1${DASH}28 Oct`
);
expectEqual(
  "expense-to-income change",
  nov.changes.expenseToIncome?.label,
  `+1,8${NB}pp vs 1${DASH}28 Oct`
);
expectEqual("income tone", nov.changes.income?.tone, "positive");
expectEqual("expenses tone", nov.changes.expenses?.tone, "negative");

// Like for like: the comparison period is 1-28 Oct, same length as 1-28 Nov
const partial = previousPeriod("2026-11-01", "2026-11-30", TODAY);
expectEqual("partial from", partial.from, "2026-10-01");
expectEqual("partial to", partial.to, "2026-10-28");
// A complete month compares with the whole previous month
const complete = previousPeriod("2026-10-01", "2026-10-31", TODAY);
expectEqual("complete from", complete.from, "2026-09-01");
expectEqual("complete to", complete.to, "2026-09-30");
expectEqual("complete label", complete.vsLabel, "vs Sep");
// A range ending today compares with the preceding range of the same length
const week7 = previousPeriod("2026-11-22", "2026-11-28", TODAY);
expectEqual("week from", week7.from, "2026-11-15");
expectEqual("week to", week7.to, "2026-11-21");
// One day into a month: "vs 1 Oct"
const day1 = previousPeriod("2026-11-01", "2026-11-30", "2026-11-01");
expectEqual("day one label", day1.vsLabel, "vs 1 Oct");

// Averages
const avg = nov.averages;
expectEqual("avg months", avg.months, [
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
]);
expectEqual("avg span", avg.spanLabel, "Jun to Oct 2026");
expectEqual("avg count label", avg.countLabel, "5-month avg");
expectEqual("avg current label", avg.currentLabel, "Nov so far");
expectEqual("avg income", avg.income, 4126.48);
expectEqual("avg expenses", avg.expenses, 2986.58);
expectEqual("avg net", avg.net, 1139.9);
expectEqual("avg ratio", avg.expenseToIncomeAvg?.toFixed(1), "72.4");
expectEqual(
  "avg columns",
  avg.columns.map((c) => `${c.label}${c.incomplete ? "*" : ""}`),
  ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov*"]
);

// Donut and footer
expectEqual("donut total", nov.categoryGroups.total, 3167.05);
expectEqual(
  "donut groups",
  nov.categoryGroups.groups.map((g) => [g.label, g.amount]),
  [
    ["Rent", 950],
    ["Groceries", 916.48],
    ["Bills", 351.14],
    ["Shopping", 279.34],
    ["Transport", 223.39],
    ["Dining", 146.41],
    ["Other", 300.29],
  ]
);
expectEqual("transaction count", nov.transactionCount, 57);
expectEqual("period label", nov.periodLabel, "1 Nov 2026 to 28 Nov 2026");
expectEqual("period end", nov.periodTo, "2026-11-28");

// Edge: single account and a multi-month range
const giro = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-11-01",
  endDate: "2026-11-30",
  accountId: "demo_checking",
  today: TODAY,
});
expectEqual("single account total", giro.hero.total, 11698.06);

// Hero for one account (today 28 Nov): every figure is that account's own
const giroHero = giro.hero;
expectEqual("giro hero name", giroHero.accountName, "Girokonto");
expectEqual(
  "giro hero month ends",
  giroHero.monthEnds.map((m) => m.total),
  giroHero.monthEnds.map((m) => m.byAccount["demo_checking"])
);
expectEqual(
  "giro hero month ends hold one account",
  giroHero.monthEnds.every((m) => Object.keys(m.byAccount).length === 1),
  true
);
const gLast = giroHero.monthEnds[giroHero.monthEnds.length - 1];
const gPrev = giroHero.monthEnds[giroHero.monthEnds.length - 2];
const gFirst = giroHero.monthEnds[0];
expectEqual("giro hero last = total", gLast.total, giroHero.total);
expectEqual(
  "giro hero vs prev amount",
  giroHero.vsPrevMonthEnd?.amount,
  Math.round((gLast.total - gPrev.total) * 100) / 100
);
expectEqual(
  "giro hero vs prev pct",
  giroHero.vsPrevMonthEnd?.pct?.toFixed(4),
  (((gLast.total - gPrev.total) / Math.abs(gPrev.total)) * 100).toFixed(4)
);
expectEqual(
  "giro hero since amount",
  giroHero.sinceStart?.amount,
  Math.round((gLast.total - gFirst.total) * 100) / 100
);
// Savings is flat in the demo data, so its hero shows no movement
const sparHero = buildDashboardData({
  transactions: db.transactions,
  accounts,
  accountId: "demo_savings",
  today: TODAY,
}).hero;
expectEqual("savings hero total", sparHero.total, 12500);
expectEqual("savings hero since", sparHero.sinceStart?.amount, 0);
// All accounts: unchanged (no account name, combined figures)
expectEqual("all hero name", nov.hero.accountName, null);

const range = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-07-01",
  endDate: "2026-09-30",
  today: TODAY,
});
expectEqual("range averages months", range.averages.months, [
  "2026-07",
  "2026-08",
  "2026-09",
]);
expectEqual("range averages basis", range.averages.basis, "range");
expectEqual("range averages span", range.averages.spanLabel, "Jul to Sep 2026");
expectEqual("range label", range.changes.income?.vsLabel, "vs previous period");
expectEqual("range spark ends Sep", range.sparkMonths.at(-1)?.month, "2026-09");

const rolling = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-10-30",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("rolling basis", rolling.averages.basis, "recent");
expectEqual("rolling span", rolling.averages.spanLabel, "Jun to Oct 2026");
expectEqual("rolling income", rolling.averages.income, 4126.48);
expectEqual("rolling current", rolling.averages.currentLabel, "Nov so far");

// A range shorter than a month (last 7 days) uses the latest complete months
const week = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-11-22",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("week basis", week.averages.basis, "recent");
expectEqual("week span", week.averages.spanLabel, "Jun to Oct 2026");
expectEqual(
  "week never averages Nov",
  week.averages.months.includes("2026-11"),
  false
);
expectEqual("week current", week.averages.currentLabel, "Nov so far");

// Hero is balance today: it does not follow the range
expectEqual("hero ignores range", eur(range.hero.total), `24.198,06${NB}€`);
expectEqual(
  "balance history follows range end",
  range.balanceMonthEnds.at(-1)?.month,
  "2026-09"
);

// A previous period without income shows a neutral note, not a delta
const noPrev = buildDashboardData({
  transactions: db.transactions.filter(
    (t) => t.amount < 0 || t.bookingDate >= "2026-11-01"
  ),
  accounts,
  startDate: "2026-11-01",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("note income", noPrev.changes.income?.mode, "note");
expectEqual(
  "note income text",
  noPrev.changes.income?.text,
  "No income in previous period"
);
expectEqual("note tone", noPrev.changes.income?.tone, "muted");

// History starting mid-June: the partial June is left out of the six-month
// charts (spec 5.5) unless June itself is selected.
const midJune = db.transactions.filter((t) => t.bookingDate >= "2026-06-15");
const trimmed = buildDashboardData({
  transactions: midJune,
  accounts,
  startDate: "2026-11-01",
  endDate: "2026-11-30",
  today: TODAY,
});
expectEqual(
  "partial first month left out",
  trimmed.sparkMonths.map((m) => m.month),
  ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]
);
expectEqual(
  "balance history follows the same months",
  trimmed.balanceMonthEnds.map((m) => m.month),
  ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]
);
const june = buildDashboardData({
  transactions: midJune,
  accounts,
  startDate: "2026-06-01",
  endDate: "2026-06-30",
  today: TODAY,
});
expectEqual(
  "selected partial month stays",
  june.sparkMonths.at(-1)?.month,
  "2026-06"
);

// Bottom charts follow the selected range (chartMonths / chartMonthEnds).
const inRangeSum = (from: string, to: string, sign: 1 | -1): number =>
  Math.round(
    transactions
      .filter(
        (t) =>
          t.bookingDate >= from &&
          t.bookingDate <= to &&
          (sign === 1 ? t.amount > 0 : t.amount < 0)
      )
      .reduce((sum, t) => sum + Math.abs(t.amount), 0) * 100
  ) / 100;

const last30 = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-10-30",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual(
  "last 30 days gives two months",
  last30.chartMonths.map((m) => m.month),
  ["2026-10", "2026-11"]
);
expectEqual(
  "last 30 days: Oct counts only 30-31 Oct",
  last30.chartMonths[0]?.income,
  inRangeSum("2026-10-30", "2026-10-31", 1)
);
expectEqual(
  "last 30 days: Nov counts only 1-28 Nov",
  last30.chartMonths[1]?.expenses,
  inRangeSum("2026-11-01", "2026-11-28", -1)
);
expectEqual(
  "last 30 days: both months partial",
  last30.chartMonths.map((m) => m.incomplete),
  [true, true]
);
expectEqual(
  "last 30 days: month ends match the months",
  last30.chartMonthEnds.map((m) => m.month),
  ["2026-10", "2026-11"]
);

// A range starting mid-month over four calendar months drops the partial
// leading month (5 Jul start: Jul is a stub, Aug to Oct remain).
const midMonthStart = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-07-05",
  endDate: "2026-10-31",
  today: TODAY,
});
expectEqual(
  "mid-month start over 4 months drops the partial leading month",
  midMonthStart.chartMonths.map((m) => m.month),
  ["2026-08", "2026-09", "2026-10"]
);
expectEqual(
  "mid-month start: month ends follow the same months",
  midMonthStart.chartMonthEnds.map((m) => m.month),
  ["2026-08", "2026-09", "2026-10"]
);

const singleMonth = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-09-01",
  endDate: "2026-09-30",
  today: TODAY,
});
expectEqual(
  "single month falls back to six months",
  singleMonth.chartMonths.map((m) => m.month),
  singleMonth.sparkMonths.map((m) => m.month)
);
expectEqual(
  "single month fallback has several bars",
  singleMonth.chartMonths.length > 1,
  true
);
expectEqual(
  "single month: selected month is the last bar",
  singleMonth.chartMonths.at(-1)?.month,
  "2026-09"
);

expectEqual(
  "three-month range gives exactly three months",
  range.chartMonths.map((m) => m.month),
  ["2026-07", "2026-08", "2026-09"]
);
expectEqual(
  "three-month range: complete months",
  range.chartMonths.map((m) => m.incomplete),
  [false, false, false]
);
expectEqual(
  "three-month range: month ends follow",
  range.chartMonthEnds.map((m) => m.month),
  ["2026-07", "2026-08", "2026-09"]
);

finish("dashboard.check");
