/**
 * W08 insights-engine check. Run: npx --yes tsx scripts/checks/insights.check.ts
 * Expected figures come from the redesign figures.md (today = 28 Nov 2026).
 */

import { formatApproxEuro, formatCurrency } from "@/lib/format";
import { buildInsights, type InsightGate } from "@/lib/stats/insights";

import { TODAY, db, expectEqual, finish, transactions } from "./fixture";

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
  "Jun to Oct 2026, complete months"
);

// Safety net
const safety = ready("safety", d.safetyNet);
expectEqual("safety months", safety.monthsText, "7,4");
expectEqual("safety status", safety.statusLabel, "Excellent coverage");
expectEqual(
  "safety avg spending",
  eur(safety.avgMonthlySpending),
  eur(3116.57)
);

// Volatility
const vol = ready("volatility", d.volatility);
expectEqual("sigma", eur(vol.sigma), eur(165.67));
expectEqual("variation", Math.round(vol.variationPercent * 10) / 10, 5.3);
expectEqual(
  "outside months",
  vol.months
    .filter((m) => m.outside)
    .map((m) => `${m.shortLabel} ${whole(m.deviation)}`),
  ["Jun -188", "Aug 190", "Oct 201"]
);
expectEqual("volatility months", vol.months.length, 5);

// Weekday
const wk = ready("weekday", d.weekday);
expectEqual("weekend diff", Math.round(wk.differencePercent * 10) / 10, -15);
expectEqual("weekend avg", eur(wk.weekend.average), eur(112.74));
expectEqual("weekday avg", eur(wk.weekday.average), eur(132.69));
expectEqual("weekday days", [wk.weekday.days, wk.weekend.days], [86, 37]);
expectEqual(
  "without regular",
  [
    eur(wk.weekdayWithoutRegular.average),
    eur(wk.weekendWithoutRegular.average),
  ],
  [eur(66.27), eur(73.78)]
);

// Budget split
const split = ready("split", d.budgetSplit);
expectEqual(
  "50/30/20",
  [split.needs.percent, split.wants.percent, split.saved.percent],
  [60, 18, 22]
);
expectEqual(
  "split amounts",
  [eur(split.needs.amount), eur(split.wants.amount), eur(split.saved.amount)],
  [eur(11906.61), eur(3676.24), eur(4418.99)]
);
expectEqual("split income", eur(split.income), eur(20001.84));
expectEqual(
  "split deltas",
  [split.needs.diffPp, split.wants.diffPp, split.saved.diffPp],
  [10, -12, 2]
);

// Projection
const proj = ready("projection", d.projection);
expectEqual(
  "projections 1/3/5/10",
  [1, 3, 5, 10].map((y) => formatApproxEuro(proj.points[y - 1].projected)),
  ["~33.675 €", "~54.887 €", "~76.098 €", "~129.126 €"].map((s) => s)
);
expectEqual(
  "range",
  [whole(proj.rangeLow), whole(proj.rangeHigh)],
  [126211, 132040]
);
expectEqual("monthly saving", eur(proj.monthlySaving), eur(883.8));
expectEqual("projection caveat", proj.caveat !== null && proj.lowHistory, true);

// Recurring
const rec = ready("recurring", d.recurring);
expectEqual("recurring groups", rec.groupCount, 10);
expectEqual("recurring total", eur(rec.monthlyTotal), eur(1495.87));
expectEqual("recurring share", rec.incomeSharePercent, 37);
expectEqual("income avg", eur(rec.avgMonthlyIncome), eur(4000.37));
expectEqual(
  "income note",
  rec.income.map((i) => [i.payee, eur(i.amount)]),
  [["TechCorp GmbH", eur(3956.7)]]
);

// Last 30 days
const pulse = ready("pulse", d.lastThirtyDays);
expectEqual("pulse window", pulse.metaText, "30 Oct to 28 Nov 2026");
expectEqual("pulse days", pulse.days.length, 30);
expectEqual("pulse median", whole(pulse.median), 51);
expectEqual("pulse empty days", pulse.emptyDays, 8);
expectEqual(
  "pulse biggest",
  [eur(pulse.biggest?.amount ?? 0), pulse.biggest?.date],
  [eur(1514.42), "2026-11-01"]
);
expectEqual(
  "pulse income",
  pulse.incomes.map((i) => [eur(i.amount), i.date]),
  [[eur(4075.75), "2026-11-01"]]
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
