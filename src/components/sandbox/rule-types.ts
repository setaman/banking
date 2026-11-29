/**
 * Shared types and pure helpers for the Sandbox what-if rules (spec 7.41, 9.4):
 * the four rule types, their defaults, the plain-language summaries and the
 * de-DE number formats used by the rule rows and editors.
 */

import {
  CalendarDays,
  Repeat,
  Scissors,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { formatCurrency, formatCurrencyWhole } from "@/lib/format";
import type { ScenarioRule } from "@/lib/stats/sandbox-projector";

export type RuleType = ScenarioRule["type"];

/** Fields of a rule that an editor may change (everything except the id). */
export type RulePatch = Partial<Omit<ScenarioRule, "id">>;

/** A fixed regular payment the user may cancel in the sandbox. */
export interface RecurringOption {
  /** Payee name (the rule's `subscriptionName`). */
  readonly name: string;
  /** Absolute amount per month in euros. */
  readonly monthlyAmount: number;
}

export interface RuleTypeInfo {
  readonly type: RuleType;
  readonly title: string;
  readonly icon: LucideIcon;
}

const MINUS = "−";
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DE_ONE_DECIMAL = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const DE_WHOLE = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });

/** Menu order and icons of the four what-if types. */
export const RULE_TYPES: readonly RuleTypeInfo[] = [
  { type: "recurring", title: "Monthly change", icon: Repeat },
  { type: "onetime", title: "One-time payment", icon: CalendarDays },
  { type: "subscription", title: "Cancel a payment", icon: Scissors },
  { type: "investment", title: "Invest monthly", icon: TrendingUp },
];

/** One-line example under each type title (add menu and starters). */
export function ruleTypeDescription(
  type: RuleType,
  options: readonly RecurringOption[]
): string {
  switch (type) {
    case "recurring":
      return "A raise, a new cost, higher rent";
    case "onetime":
      return "A car, a bonus, a holiday";
    case "subscription":
      return options.length > 0
        ? `${options.length} fixed payments found`
        : "No fixed payments found yet";
    case "investment":
      return "A savings plan with a yearly return";
  }
}

/**
 * Cancel list from detected recurring groups: fixed payments only (variable
 * groups such as groceries cannot be cancelled), one per payee, largest first.
 * Feed `detectRecurring` the complete-months subset.
 */
export function toRecurringOptions(
  groups: readonly {
    readonly counterparty: string;
    readonly monthlyAmount: number;
    readonly isFixed: boolean;
  }[]
): RecurringOption[] {
  const seen = new Set<string>();
  const options: RecurringOption[] = [];
  for (const g of groups) {
    if (!g.isFixed || seen.has(g.counterparty)) continue;
    seen.add(g.counterparty);
    options.push({ name: g.counterparty, monthlyAmount: g.monthlyAmount });
  }
  return sortRecurringOptions(options);
}

/** Cancel list order: largest monthly amount first. */
export function sortRecurringOptions(
  options: readonly RecurringOption[]
): RecurringOption[] {
  return [...options].sort((a, b) => b.monthlyAmount - a.monthlyAmount);
}

/**
 * Builds the rule a type starts with (spec 9.4): Monthly change +200 € from
 * now; One-time payment −5.000 € in year 2; Cancel the smallest payment that
 * is not cancelled yet (the last in the list); Invest 300 € a month at 7 %.
 * The id is added by `useScenarios().addRule`.
 */
export function buildRuleDefaults(
  type: RuleType,
  options: readonly RecurringOption[],
  existingRules: readonly ScenarioRule[]
): Omit<ScenarioRule, "id"> {
  switch (type) {
    case "recurring":
      return {
        type,
        name: "Monthly change",
        enabled: true,
        amount: 200,
        startMonthOffset: 0,
      };
    case "onetime":
      return {
        type,
        name: "One-time payment",
        enabled: true,
        amount: -5000,
        startMonthOffset: 0,
        targetYear: 2,
      };
    case "subscription": {
      const sorted = sortRecurringOptions(options);
      const used = new Set(
        existingRules.flatMap((r) =>
          r.type === "subscription" && r.subscriptionName
            ? [r.subscriptionName]
            : []
        )
      );
      const free = sorted.filter((o) => !used.has(o.name));
      const pick = free[free.length - 1] ?? sorted[sorted.length - 1];
      return {
        type,
        name: pick ? `Cancel ${pick.name}` : "Cancel a payment",
        enabled: true,
        amount: pick?.monthlyAmount ?? 0,
        startMonthOffset: 0,
        subscriptionName: pick?.name ?? "",
      };
    }
    case "investment":
      return {
        type,
        name: "ETF investment",
        enabled: true,
        amount: 300,
        startMonthOffset: 0,
        annualRate: 0.07,
      };
  }
}

/** "Feb 2027": the calendar month `offset` months after `from` (default now). */
export function monthLabel(offset: number, from: Date = new Date()): string {
  const t = from.getFullYear() * 12 + from.getMonth() + offset;
  return `${MONTHS[t % 12]} ${Math.floor(t / 12)}`;
}

/** Signed whole euros with a real minus sign: "+250 €", "−18.000 €", "±0 €". */
export function signedWhole(n: number): string {
  const r = Math.round(n);
  if (r === 0) return "±0 €";
  return `${r > 0 ? "+" : MINUS}${formatCurrencyWhole(Math.abs(r))}`;
}

/** Whole euros without sign: "300 €". */
export function wholeEuro(n: number): string {
  return formatCurrencyWhole(n);
}

/** "7,0 %" */
export function percentOneDecimal(rate: number): string {
  return `${DE_ONE_DECIMAL.format(rate)} %`;
}

/** "Year 3 (Nov 2029)" */
export function yearLabel(year: number, from?: Date): string {
  return `Year ${year} (${monthLabel(year * 12, from)})`;
}

/** Plain-language summary under the rule name (spec 9.4). */
export function summarizeRule(rule: ScenarioRule, from?: Date): string {
  switch (rule.type) {
    case "recurring":
      return `${signedWhole(rule.amount)} a month${
        rule.startMonthOffset
          ? `, from ${monthLabel(rule.startMonthOffset, from)}`
          : ", starting now"
      }`;
    case "onetime":
      return `${signedWhole(rule.amount)} once, in ${monthLabel(
        (rule.targetYear ?? 1) * 12,
        from
      )}`;
    case "subscription":
      return rule.subscriptionName
        ? `Keeps ${formatCurrency(Math.abs(rule.amount))} a month`
        : "Choose a payment to cancel";
    case "investment":
      return `${wholeEuro(rule.amount)} a month at ${percentOneDecimal(
        (rule.annualRate ?? 0) * 100
      )} a year`;
  }
}

/** Spoken value of a money amount for `aria-valuetext`: "plus 250 euros". */
export function spokenEuros(n: number): string {
  const abs = DE_WHOLE.format(Math.abs(n));
  if (n === 0) return "0 euros";
  return `${n > 0 ? "plus" : "minus"} ${abs} euros`;
}
