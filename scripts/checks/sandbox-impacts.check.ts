/**
 * W06 sandbox check. Run: npx --yes tsx scripts/checks/sandbox-impacts.check.ts
 * Per-rule impacts must add up to the hero difference (scenario - baseline at
 * month 120) within 0,01 EUR; an investment at 0 % has impact 0.
 */

import { calculateMonthlyFlow } from "@/lib/stats/calculations";
import {
  calculateSandboxPrediction,
  computeRuleImpacts,
  type ScenarioRule,
} from "@/lib/stats/sandbox-projector";

import {
  TODAY,
  expectClose,
  expectEqual,
  finish,
  transactions,
} from "./fixture";

const BALANCE = 23069.81;
const NOW = TODAY.slice(0, 7);
const flow = calculateMonthlyFlow(transactions, TODAY);

const rule = (
  r: Partial<ScenarioRule> & Pick<ScenarioRule, "id" | "type">
): ScenarioRule => ({
  name: r.id,
  enabled: true,
  amount: 0,
  startMonthOffset: 0,
  ...r,
});

function heroDiff(rules: ScenarioRule[]): { diff: number; sum: number } | null {
  const res = calculateSandboxPrediction(BALANCE, flow, rules, 10, NOW);
  const impacts = computeRuleImpacts(BALANCE, flow, rules, 10, NOW);
  if (res.status !== "ok" || !impacts) return null;
  const last = res.points[res.points.length - 1];
  const diff = last.scenario - last.baseline;
  const sum = rules
    .filter((r) => r.enabled)
    .reduce((s, r) => s + impacts[r.id], 0);
  return { diff, sum };
}

const demo: ScenarioRule[] = [
  rule({ id: "a", type: "recurring", amount: 250, startMonthOffset: 3 }),
  rule({ id: "b", type: "onetime", amount: -18000, targetYear: 3 }),
  rule({
    id: "c",
    type: "subscription",
    amount: 29.99,
    subscriptionName: "McFit GmbH",
  }),
  rule({ id: "d", type: "investment", amount: 300, annualRate: 0.07 }),
  rule({
    id: "e",
    type: "recurring",
    amount: -80,
    startMonthOffset: 12,
    enabled: false,
  }),
];

const base = calculateSandboxPrediction(BALANCE, flow, [], 10, NOW);
expectEqual("status ok", base.status, "ok");
if (base.status === "ok") {
  expectEqual("121 points (month 0..120)", base.points.length, 121);
  expectEqual("point 0 is the balance", base.points[0].scenario, BALANCE);
  expectEqual("mean monthly net", base.meanMonthlyNet, 883.8);
  expectEqual("baseline month 12", Math.round(base.points[12].baseline), 33675);
  expectEqual(
    "baseline month 120",
    Math.round(base.points[120].baseline),
    129126
  );
}

const d = heroDiff(demo);
console.log("demo diff", d);
expectEqual(
  "demo: impacts sum = hero difference",
  d !== null && Math.abs(d.diff - d.sum) <= 0.01,
  true
);

const impacts = computeRuleImpacts(BALANCE, flow, demo, 10, NOW)!;
// Float sums: compare with a tolerance, not strictly.
expectClose("one-time -18000 impact", impacts.b, -18000);
expectEqual("subscription impact", Math.round(impacts.c * 100) / 100, 3598.8);
expectEqual(
  "disabled rule reports if-on impact",
  Math.round(impacts.e * 100) / 100,
  -80 * 109
);

const zero = [
  rule({ id: "z", type: "investment", amount: 300, annualRate: 0 }),
];
expectEqual(
  "300 EUR/month at 0 % impact 0",
  computeRuleImpacts(BALANCE, flow, zero, 10, NOW)!.z,
  0
);
const zd = heroDiff(zero);
expectEqual(
  "300 EUR/month at 0 % hero difference 0",
  zd !== null && Math.abs(zd.diff) <= 0.01,
  true
);

// Random rule sets (deterministic LCG).
let seed = 42;
const rnd = (): number =>
  (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const types = ["recurring", "onetime", "subscription", "investment"] as const;
let worst = 0;
for (let i = 0; i < 200; i++) {
  const n = 1 + Math.floor(rnd() * 6);
  const rules: ScenarioRule[] = [];
  for (let k = 0; k < n; k++) {
    const type = types[Math.floor(rnd() * 4)];
    rules.push(
      rule({
        id: `r${k}`,
        type,
        enabled: rnd() > 0.25,
        amount: Math.round((rnd() - 0.4) * 5000),
        startMonthOffset: Math.floor(rnd() * 13),
        targetYear: 1 + Math.floor(rnd() * 10),
        annualRate: Math.round(rnd() * 24) / 200,
      })
    );
  }
  const r = heroDiff(rules);
  if (r) worst = Math.max(worst, Math.abs(r.diff - r.sum));
}
console.log("worst deviation over 200 random sets:", worst);
expectEqual(
  "random sets: impacts sum = hero difference (<= 0,01)",
  worst <= 0.01,
  true
);

finish("sandbox-impacts");
