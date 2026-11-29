/**
 * W08 insights-engine check. Run: npx --yes tsx scripts/checks/insights.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { formatApproxEuro, formatCurrency } from "@/lib/format";
import { buildInsights, type InsightGate } from "@/lib/stats/insights";

import { TODAY, expectEqual, finish, transactions } from "./fixture";

interface DemoDb {
  balances: { accountId: string; amount: number; fetchedAt: string }[];
}
const db = JSON.parse(
  readFileSync(resolve(process.cwd(), "data/db-demo.json"), "utf8")
) as DemoDb;
const latest = new Map<string, { at: string; amount: number }>();
for (const b of db.balances) {
  const cur = latest.get(b.accountId);
  if (!cur || b.fetchedAt > cur.at)
    latest.set(b.accountId, { at: b.fetchedAt, amount: b.amount });
}
const balance = [...latest.values()].reduce((s, b) => s + b.amount, 0);

function ready<T>(label: string, g: InsightGate<T>): T {
  if (g.status !== "ready") {
    console.log(`FAIL ${label}: gate is ${g.status}`);
    process.exit(1);
  }
  return g.data;
}

const d = buildInsights({ transactions, balance, today: TODAY });
const eur = (n: number): string => formatCurrency(n);
const whole = (n: number): number => Math.round(n);

// Basis
expectEqual("basis span", d.basis.spanLabel, "Jun to Oct 2026");
expectEqual(
  "basis header",
  d.basis.headerText,
  "Based on Jun to Oct 2026, all accounts"
);
expectEqual(
  "basis footer",
  d.basis.footer,
  "Insights use complete months only. May 2026 (4 days of data) and November so far are left out."
);

// Safety net
const safety = ready("safety", d.safetyNet);
expectEqual("safety months", safety.monthsText, "8,1");
expectEqual("safety status", safety.statusLabel, "Excellent coverage");
expectEqual(
  "safety avg spending",
  eur(safety.avgMonthlySpending),
  eur(2986.58)
);

// Volatility
const vol = ready("volatility", d.volatility);
expectEqual("sigma", eur(vol.sigma), eur(278.31));
expectEqual("variation", Math.round(vol.variationPercent * 10) / 10, 9.3);
expectEqual(
  "outside months",
  vol.outsideMonths.map((m) => `${m.shortLabel} ${whole(m.deviation)}`),
  ["Aug 434", "Sep -324"]
);
expectEqual("volatility months", vol.months.length, 5);

// Weekday
const wk = ready("weekday", d.weekday);
expectEqual("weekend diff", Math.round(wk.differencePercent * 10) / 10, -21.2);
expectEqual("weekend avg", eur(wk.weekend.average), eur(105.27));
expectEqual("weekday avg", eur(wk.weekday.average), eur(133.57));
expectEqual("weekday days", [wk.weekday.days, wk.weekend.days], [85, 34]);
expectEqual(
  "without regular",
  [
    eur(wk.weekdayWithoutRegular.average),
    eur(wk.weekendWithoutRegular.average),
  ],
  [eur(65.59), eur(64.76)]
);

// Budget split
const split = ready("split", d.budgetSplit);
expectEqual(
  "50/30/20",
  [split.needs.percent, split.wants.percent, split.saved.percent],
  [54, 18, 28]
);
expectEqual(
  "split amounts",
  [eur(split.needs.amount), eur(split.wants.amount), eur(split.saved.amount)],
  [eur(11174.95), eur(3757.95), eur(5699.52)]
);
expectEqual("split income", eur(split.income), eur(20632.42));
expectEqual(
  "split deltas",
  [split.needs.diffPp, split.wants.diffPp, split.saved.diffPp],
  [4, -12, 8]
);

// Projection
const proj = ready("projection", d.projection);
expectEqual(
  "projections 1/3/5/10",
  [1, 3, 5, 10].map((y) => formatApproxEuro(proj.points[y - 1].projected)),
  ["~37.877 €", "~65.235 €", "~92.592 €", "~160.987 €"].map((s) => s)
);
expectEqual(
  "range",
  [whole(proj.rangeLow), whole(proj.rangeHigh)],
  [158215, 163759]
);
expectEqual("monthly saving", eur(proj.monthlySaving), eur(1139.9));
expectEqual("projection caveat", proj.caveat !== null && proj.lowHistory, true);

// Recurring
const rec = ready("recurring", d.recurring);
expectEqual("recurring groups", rec.groupCount, 10);
expectEqual("recurring total", eur(rec.monthlyTotal), eur(1582.98));
expectEqual("recurring share", rec.incomeSharePercent, 38);
expectEqual("recurring largest", rec.largest?.sharePercent, 60);
expectEqual("income avg", eur(rec.avgMonthlyIncome), eur(4126.48));
expectEqual(
  "income note",
  rec.income.map((i) => [eur(i.amount), i.everyDays, i.seen]),
  [[eur(4070.34), 31, 5]]
);
expectEqual(
  "other note",
  rec.otherNote,
  "Other includes Healthcare 29,99 €, Entertainment 23,98 €."
);

// Last 30 days
const pulse = ready("pulse", d.lastThirtyDays);
expectEqual("pulse window", pulse.metaText, "30 Oct to 28 Nov 2026");
expectEqual("pulse days", pulse.days.length, 30);
expectEqual("pulse median", whole(pulse.median), 44);
expectEqual("pulse empty days", pulse.emptyDays, 4);
expectEqual(
  "pulse biggest",
  [eur(pulse.biggest?.amount ?? 0), pulse.biggest?.date],
  [eur(1468.06), "2026-11-01"]
);
expectEqual(
  "pulse income",
  pulse.incomes.map((i) => [eur(i.amount), i.date]),
  [
    [eur(4164.25), "2026-11-01"],
    [eur(99.64), "2026-11-04"],
  ]
);

// Insufficient history: only 1 complete month
const early = buildInsights({
  transactions: transactions.filter((t) => t.bookingDate < "2026-07-01"),
  balance,
  today: "2026-07-05",
});
expectEqual("early projection gated", early.projection.status, "insufficient");
expectEqual("early volatility gated", early.volatility.status, "insufficient");
expectEqual("early recurring gated", early.recurring.status, "insufficient");
expectEqual("early weekday ready", early.weekday.status, "ready");
expectEqual("early safety ready", early.safetyNet.status, "ready");
expectEqual("early budget ready", early.budgetSplit.status, "ready");

// Empty
const empty = buildInsights({ transactions: [], balance: 0, today: TODAY });
expectEqual("empty hasData", empty.hasData, false);

finish("insights");
