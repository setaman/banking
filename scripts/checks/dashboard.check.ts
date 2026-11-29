/**
 * W07 dashboard-data check. Run: npx --yes tsx scripts/checks/dashboard.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { UnifiedTransaction } from "@/lib/banking/types";
import { buildDashboardData } from "@/lib/stats/dashboard";
import { formatCurrency } from "@/lib/format";

import { TODAY, expectEqual, finish } from "./fixture";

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
expectEqual("income change", nov.changes.income?.label, `+1,3${NB}% vs Oct`);
expectEqual(
  "expenses change",
  nov.changes.expenses?.label,
  `${M}0,5${NB}% vs Oct`
);
expectEqual("net change", nov.changes.net?.label, `+6,8${NB}% vs Oct`);
expectEqual(
  "savings-rate change",
  nov.changes.savingsRate?.label,
  `+1,3${NB}pp vs Oct`
);
expectEqual(
  "expense-to-income change",
  nov.changes.expenseToIncome?.label,
  `${M}1,3${NB}pp vs Oct`
);
expectEqual("income tone", nov.changes.income?.tone, "positive");
expectEqual("expenses tone", nov.changes.expenses?.tone, "positive");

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
expectEqual("range label", range.changes.income?.vsLabel, "vs previous period");
expectEqual("range spark ends Sep", range.sparkMonths.at(-1)?.month, "2026-09");

const rolling = buildDashboardData({
  transactions: db.transactions,
  accounts,
  startDate: "2026-10-30",
  endDate: "2026-11-28",
  today: TODAY,
});
expectEqual("rolling span", rolling.averages.spanLabel, "Jun to Oct 2026");
expectEqual("rolling income", rolling.averages.income, 4126.48);
expectEqual("rolling current", rolling.averages.currentLabel, "Nov so far");

finish("dashboard.check");
