/**
 * W07 dashboard-data check. Run: npx --yes tsx scripts/checks/dashboard.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { UnifiedTransaction } from "@/lib/banking/types";
import { isInternalTransfer } from "@/lib/banking/internal-transfer";
import { buildMonthEndBalances } from "@/lib/stats/balance-series";
import { addDays } from "@/lib/stats/chart-buckets";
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

// Bottom charts show exactly the selected period (chartBuckets / chartBalances).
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
const round2 = (n: number): number => Math.round(n * 100) / 100;
const sumOf = (xs: readonly number[]): number =>
  round2(xs.reduce((a, b) => a + b, 0));
const currentTotal = round2(accounts.reduce((sum, a) => sum + a.balance, 0));

// 5 days: one bucket per day, in-range totals add up to the period totals.
const fiveDays = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-11-24",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual(
  "5 days: one bucket per day",
  fiveDays.chartBuckets.map((b) => b.key),
  ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"]
);
expectEqual("5 days: granularity", fiveDays.chartGranularity, "day");
expectEqual(
  "5 days: income sums to the period",
  sumOf(fiveDays.chartBuckets.map((b) => b.income)),
  fiveDays.periodStats.income
);
expectEqual(
  "5 days: expenses sum to the period",
  sumOf(fiveDays.chartBuckets.map((b) => b.expenses)),
  fiveDays.periodStats.expenses
);
expectEqual(
  "5 days: a day counts only its own bookings",
  fiveDays.chartBuckets[2]?.expenses,
  inRangeSum("2026-11-26", "2026-11-26", -1)
);
expectEqual(
  "5 days: only today is unfinished, no day is partial",
  fiveDays.chartBuckets.map((b) => [b.partial, b.incomplete]),
  [
    [false, false],
    [false, false],
    [false, false],
    [false, false],
    [false, true],
  ]
);
expectEqual(
  "5 days: day labels",
  fiveDays.chartBuckets.map((b) => b.label),
  ["24 Nov", "25 Nov", "26 Nov", "27 Nov", "28 Nov"]
);
expectEqual(
  "5 days: balance series has one value per bucket",
  fiveDays.chartBalances.length,
  fiveDays.chartBuckets.length
);
expectEqual(
  "5 days: last balance is the current balance",
  fiveDays.chartBalances.at(-1)?.total,
  currentTotal
);

// A whole month so far: every day, zero days included.
const thisMonth = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-11-01",
  endDate: "2026-11-30",
  today: TODAY,
});
expectEqual("this month: 28 day buckets", thisMonth.chartBuckets.length, 28);
expectEqual(
  "this month: last bucket ends today",
  thisMonth.chartBuckets.at(-1)?.to,
  TODAY
);
expectEqual(
  "this month: income sums to the period",
  sumOf(thisMonth.chartBuckets.map((b) => b.income)),
  thisMonth.periodStats.income
);

// Day balances use the same backwards walk as the month-end builder.
const oct31 = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-10-28",
  endDate: "2026-11-02",
  today: TODAY,
});
expectEqual(
  "day balance on 31 Oct equals the October month-end balance",
  oct31.chartBalances.find((b) => b.date === "2026-10-31")?.total,
  buildMonthEndBalances(
    ["2026-10"],
    accounts.map((a) => ({ id: a.id, balance: a.balance })),
    db.transactions,
    TODAY
  )[0].total
);

// About 90 days: one bucket per ISO week, edge weeks clipped and partial.
const ninety = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-08-30",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("90 days: granularity", ninety.chartGranularity, "week");
expectEqual("90 days: 14 week buckets", ninety.chartBuckets.length, 14);
expectEqual(
  "90 days: weeks start on Monday and edges are clipped",
  [
    ninety.chartBuckets[0],
    ninety.chartBuckets[1],
    ninety.chartBuckets.at(-1),
  ].map((b) => [b?.key, b?.from, b?.to]),
  [
    ["2026-08-24", "2026-08-30", "2026-08-30"],
    ["2026-08-31", "2026-08-31", "2026-09-06"],
    ["2026-11-23", "2026-11-23", "2026-11-28"],
  ]
);
expectEqual(
  "90 days: first and last week partial, the rest whole",
  ninety.chartBuckets.map((b) => b.partial),
  ninety.chartBuckets.map((_, i) => i === 0 || i === 13)
);
expectEqual(
  "90 days: current week is unfinished",
  ninety.chartBuckets.map((b) => b.incomplete).lastIndexOf(true),
  13
);
expectEqual(
  "90 days: income sums to the period",
  sumOf(ninety.chartBuckets.map((b) => b.income)),
  ninety.periodStats.income
);
expectEqual(
  "90 days: expenses sum to the period",
  sumOf(ninety.chartBuckets.map((b) => b.expenses)),
  ninety.periodStats.expenses
);
expectEqual(
  "90 days: a week counts only its own days",
  ninety.chartBuckets[1]?.income,
  inRangeSum("2026-08-31", "2026-09-06", 1)
);
expectEqual(
  "90 days: balance series length and end",
  [ninety.chartBalances.length, ninety.chartBalances.at(-1)?.total],
  [14, currentTotal]
);

// About 13 months (history shifted back a year to cover it): one bucket per
// calendar month, partial edge months kept and marked.
const longHistory = [
  ...db.transactions,
  ...db.transactions.map((t) => ({
    ...t,
    id: `old-${t.id}`,
    bookingDate: addDays(t.bookingDate, -400),
  })),
];
const thirteen = buildDashboardData({
  transactions: longHistory,
  accounts,
  startDate: "2025-10-15",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("13 months: granularity", thirteen.chartGranularity, "month");
expectEqual(
  "13 months: Oct 2025 to Nov 2026, no fallback and no dropped month",
  [thirteen.chartBuckets[0]?.key, thirteen.chartBuckets.at(-1)?.key],
  ["2025-10", "2026-11"]
);
expectEqual("13 months: 14 buckets", thirteen.chartBuckets.length, 14);
expectEqual(
  "13 months: partial edges kept and marked",
  [thirteen.chartBuckets[0], thirteen.chartBuckets.at(-1)].map((b) => [
    b?.from,
    b?.to,
    b?.partial,
  ]),
  [
    ["2025-10-15", "2025-10-31", true],
    ["2026-11-01", "2026-11-28", true],
  ]
);
expectEqual(
  "13 months: middle months whole",
  thirteen.chartBuckets.slice(1, -1).every((b) => !b.partial),
  true
);
expectEqual(
  "13 months: income sums to the period",
  sumOf(thirteen.chartBuckets.map((b) => b.income)),
  thirteen.periodStats.income
);
expectEqual(
  "13 months: expenses sum to the period",
  sumOf(thirteen.chartBuckets.map((b) => b.expenses)),
  thirteen.periodStats.expenses
);
expectEqual(
  "13 months: balance series length",
  thirteen.chartBalances.length,
  thirteen.chartBuckets.length
);

// A single calendar month later in the past: day buckets, nothing partial.
const septemberOnly = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-09-01",
  endDate: "2026-09-30",
  today: TODAY,
});
expectEqual(
  "past month: 30 whole day buckets",
  [
    septemberOnly.chartBuckets.length,
    septemberOnly.chartBuckets.some((b) => b.partial || b.incomplete),
  ],
  [30, false]
);

// All time starts at the first booking (no start date, or one before it).
const firstBooking = db.transactions
  .filter((t) => !isInternalTransfer(t))
  .reduce((min, t) => (t.bookingDate < min ? t.bookingDate : min), TODAY);
const allTime = buildDashboardData({
  transactions: db.transactions,
  accounts,
  today: TODAY,
});
expectEqual(
  "All time starts at the first booking",
  allTime.chartBuckets[0]?.from,
  firstBooking
);
expectEqual("All time ends today", allTime.chartBuckets.at(-1)?.to, TODAY);
expectEqual(
  "All time: income sums to the period",
  sumOf(allTime.chartBuckets.map((b) => b.income)),
  allTime.periodStats.income
);
const beforeData = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2025-01-01",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual(
  "a start before the first booking is moved up to it",
  beforeData.chartBuckets[0]?.from,
  firstBooking
);

// Range wholly in the future: nothing to chart.
const future = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-12-10",
  endDate: "2026-12-20",
  today: TODAY,
});
expectEqual("future range has no buckets", future.chartBuckets.length, 0);

finish("dashboard.check");
