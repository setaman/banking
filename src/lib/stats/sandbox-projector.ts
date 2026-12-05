/**
 * What-If Financial Sandbox — simulation engine.
 *
 * Computes monthly balance projections for up to 10 years (121 points incl. month 0) given
 * a set of scenario rules layered on top of the historical baseline. The
 * baseline is derived from the same trailing-window logic used by
 * `calculateBalancePrediction` on the Insights page, so yearly marks are
 * consistent between the two features.
 *
 * This module is pure (no I/O, no DB access). All inputs are passed in.
 */

import { format } from "date-fns";

import {
  selectProjectionWindow,
  type MonthlyFlow,
} from "@/lib/stats/calculations";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/**
 * A single scenario rule that modifies the baseline projection.
 *
 * - `recurring`     — a fixed monthly cash-flow delta starting at `startMonthOffset`.
 * - `onetime`       — a lump-sum applied once at month `targetYear * 12`.
 * - `subscription`  — models cancelling a recurring expense; the matched
 *                     counterparty's `averageAmount` is added back (positive)
 *                     for every month as long as the rule is enabled.
 * - `investment`    — own pot: `amount` moves from balance to pot each month
 *                     (total unchanged); the pot earns `annualRate / 12`.
 */
export interface ScenarioRule {
  readonly id: string;
  readonly type: "recurring" | "onetime" | "subscription" | "investment";
  readonly name: string;
  readonly enabled: boolean;
  /** Signed monthly delta for `recurring`; lump-sum for `onetime`. */
  readonly amount: number;
  /** `recurring`: applies for months m >= startMonthOffset. Ignored for `onetime`. */
  readonly startMonthOffset: number;
  /** `onetime`: target month = targetYear * 12. Range 1..10. */
  readonly targetYear?: number;
  /** `investment`: annual rate 0..0.12. */
  readonly annualRate?: number;
  /** `subscription`: matched counterparty name — cost added back as positive delta. */
  readonly subscriptionName?: string;
}

/**
 * A single monthly data point produced by the sandbox engine.
 * Month 0 is the current balance (no projection); months 1..N are forward.
 */
export interface SandboxPoint {
  readonly month: number;
  /** Baseline projected balance (no scenario rules). */
  readonly baseline: number;
  /** Baseline minus one-sigma spread. */
  readonly baselineLower: number;
  /** Baseline plus one-sigma spread. */
  readonly baselineUpper: number;
  /** Scenario-adjusted running balance. */
  readonly scenario: number;
  /** Scenario balance minus one-sigma spread. */
  readonly scenarioLower: number;
  /** Scenario balance plus one-sigma spread. */
  readonly scenarioUpper: number;
}

export type SandboxResult =
  | {
      readonly status: "ok";
      readonly points: SandboxPoint[];
      readonly meanMonthlyNet: number;
      readonly stdDevMonthlyNet: number;
    }
  | {
      readonly status: "insufficient-data";
      readonly reason: string;
    };

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Round a monetary value to the nearest cent. */
function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Compute the net cash delta contributed by enabled rules for month `m`
 * (1-based), excluding investments (see `InvestmentPots`).
 *
 * - `recurring` rules contribute `amount` when `m >= startMonthOffset`.
 * - `subscription` rules contribute `|amount|` every month.
 * - `onetime` rules are NOT handled here (see `computeOneTimeDelta`).
 */
function computeRecurringDelta(
  rules: readonly ScenarioRule[],
  m: number
): number {
  let delta = 0;

  for (const rule of rules) {
    if (!rule.enabled) continue;

    if (rule.type === "recurring" && m >= rule.startMonthOffset) {
      delta += rule.amount;
    }

    if (rule.type === "subscription") {
      // Cancelling a subscription removes an expense, adding the amount back.
      delta += Math.abs(rule.amount);
    }
  }

  return delta;
}

/**
 * Advance every enabled investment rule's own pot by one month and return
 * the total return earned this month.
 *
 * Each month the contribution moves from the balance into the pot (the total
 * does not change), the pot earns `annualRate / 12`, and only that return
 * changes the total. `pots` is mutated in place (index-aligned with `rules`).
 */
function advanceInvestmentPots(
  rules: readonly ScenarioRule[],
  pots: number[]
): number {
  let returns = 0;

  rules.forEach((rule, i) => {
    if (!rule.enabled || rule.type !== "investment") return;
    const earned = pots[i] * ((rule.annualRate ?? 0) / 12);
    pots[i] += earned + rule.amount;
    returns += earned;
  });

  return returns;
}

/**
 * Compute the one-time lump-sum delta applied at exactly month `m`.
 * `targetYear` maps to month index `targetYear * 12`.
 */
function computeOneTimeDelta(
  rules: readonly ScenarioRule[],
  m: number
): number {
  let delta = 0;

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.type !== "onetime") continue;

    const targetMonth = (rule.targetYear ?? 1) * 12;
    if (m === targetMonth) {
      delta += rule.amount;
    }
  }

  return delta;
}

// ---------------------------------------------------------------------------
// Main exported function
// ---------------------------------------------------------------------------

/**
 * Computes a monthly sandbox projection for `years` years (default 10,
 * yielding 121 monthly points incl. month 0).
 *
 * The baseline uses the same mean/stdDev derivation as
 * `calculateBalancePrediction` so that the two are numerically consistent at
 * yearly marks. The scenario layer iterates month-by-month, accumulating rule
 * contributions on top of the baseline mean.
 *
 * @param totalBalance     Current total portfolio balance (from `getTotalBalance`).
 * @param monthlyCashFlow  Chronological monthly flow array (from `calculateMonthlyFlow`).
 * @param rules            Scenario rules to apply (may be empty — baseline only).
 * @param years            Projection horizon in years. Default 10 (121 monthly points, month 0..120).
 * @param currentMonth     Override for "now" in YYYY-MM format; defaults to today.
 * @returns                `SandboxResult` — either the projection data or an
 *                         insufficient-data indicator with a human-readable reason.
 */
export function calculateSandboxPrediction(
  totalBalance: number,
  monthlyCashFlow: readonly MonthlyFlow[],
  rules: readonly ScenarioRule[],
  years: number = 10,
  currentMonth?: string
): SandboxResult {
  const resolvedCurrentMonth = currentMonth ?? format(new Date(), "yyyy-MM");

  // Derive mean and stdDev using the shared window helper (same as Insights).
  const projectionWindow = selectProjectionWindow(
    monthlyCashFlow,
    resolvedCurrentMonth
  );

  if (projectionWindow === null) {
    return {
      status: "insufficient-data",
      reason:
        "At least 3 complete months of transaction history are required to run a projection. " +
        `Only ${
          monthlyCashFlow.filter((m) => m.month !== resolvedCurrentMonth).length
        } complete month(s) found.`,
    };
  }

  const { mean: meanMonthlyNet, stdDev: stdDevMonthlyNet } = projectionWindow;

  const totalMonths = years * 12;
  const points: SandboxPoint[] = [
    {
      month: 0,
      baseline: roundCents(totalBalance),
      baselineLower: roundCents(totalBalance),
      baselineUpper: roundCents(totalBalance),
      scenario: roundCents(totalBalance),
      scenarioLower: roundCents(totalBalance),
      scenarioUpper: roundCents(totalBalance),
    },
  ];

  // Scenario total (cash + all investment pots) — starts at the current total.
  let scenarioBalance = totalBalance;
  const pots = rules.map(() => 0);

  for (let m = 1; m <= totalMonths; m++) {
    // --- Baseline (no rules) ---
    const baseline = roundCents(totalBalance + meanMonthlyNet * m);
    const spread = roundCents(stdDevMonthlyNet * Math.sqrt(m));
    const baselineLower = roundCents(baseline - spread);
    const baselineUpper = roundCents(baseline + spread);

    // --- Scenario (iterative) ---
    const recurringDelta = computeRecurringDelta(rules, m);
    const returns = advanceInvestmentPots(rules, pots);
    const oneTimeDelta = computeOneTimeDelta(rules, m);

    // Full precision during accumulation; round only on output.
    scenarioBalance += meanMonthlyNet + recurringDelta + returns + oneTimeDelta;

    points.push({
      month: m,
      baseline,
      baselineLower,
      baselineUpper,
      scenario: roundCents(scenarioBalance),
      scenarioLower: roundCents(scenarioBalance - spread),
      scenarioUpper: roundCents(scenarioBalance + spread),
    });
  }

  return {
    status: "ok",
    points,
    meanMonthlyNet: roundCents(meanMonthlyNet),
    stdDevMonthlyNet: roundCents(stdDevMonthlyNet),
  };
}

/**
 * Per-rule impact at the end of the horizon (default year 10): the final
 * scenario total with the rule switched on minus the same scenario with it
 * switched off, everything else unchanged. Disabled rules report what they
 * would add if switched on. Because investment pots are independent, the
 * impacts of all enabled rules add up to the hero difference
 * (`scenario - baseline` at the last point).
 *
 * @returns Map of rule id to impact in EUR (unrounded), or `null` when the
 *          history is insufficient for a projection.
 */
export function computeRuleImpacts(
  totalBalance: number,
  monthlyCashFlow: readonly MonthlyFlow[],
  rules: readonly ScenarioRule[],
  years: number = 10,
  currentMonth?: string
): Record<string, number> | null {
  const resolvedCurrentMonth = currentMonth ?? format(new Date(), "yyyy-MM");
  const window = selectProjectionWindow(monthlyCashFlow, resolvedCurrentMonth);
  if (window === null) return null;

  const finalTotal = (list: readonly ScenarioRule[]): number => {
    let total = totalBalance;
    const pots = list.map(() => 0);
    for (let m = 1; m <= years * 12; m++) {
      total +=
        window.mean +
        computeRecurringDelta(list, m) +
        advanceInvestmentPots(list, pots) +
        computeOneTimeDelta(list, m);
    }
    return total;
  };

  const impacts: Record<string, number> = {};
  for (const rule of rules) {
    const on = rules.map((r) =>
      r.id === rule.id ? { ...r, enabled: true } : r
    );
    const off = rules.map((r) =>
      r.id === rule.id ? { ...r, enabled: false } : r
    );
    impacts[rule.id] = finalTotal(on) - finalTotal(off);
  }
  return impacts;
}
