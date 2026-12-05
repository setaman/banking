/**
 * Shared category grouping (DESIGN-SYSTEM §8.6a).
 *
 * One function feeds every category graphic on a page (Sankey, donut, legend,
 * phone stacked bar, composition bar): categories below 2 % of total
 * spending fold into Other, at most 10 groups remain, sorted by amount
 * descending with Other always last.
 */

import type { UnifiedTransaction } from "@/lib/banking/types";
import { isInternalTransfer } from "@/lib/banking/internal-transfer";
import { classifyTransaction, type Category } from "./categories";

/** Categories below this share of total spending fold into Other. */
export const FOLD_SHARE = 0.02;
/** Maximum number of groups (Other included). */
export const MAX_GROUPS = 10;

export type SpendByCategory = Readonly<Record<string, number>>;

export interface CategoryGroup {
  /** "other" for the Other group, otherwise the lower-case category. */
  key: string;
  label: string;
  amount: number;
  /** Fraction of total spending, 0..1. */
  share: number;
  /** `share` as a rounded integer percentage (legend). */
  percent: number;
  /** Categories in this group (Other lists "Other" plus every folded one). */
  members: Category[];
  /** Folded categories (not the real "Other"), largest first. */
  includes: { category: Category; amount: number }[];
}

export interface CategoryGroups {
  total: number;
  groups: CategoryGroup[];
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Spending per category: debits only, without Income and internal transfers.
 * Amounts are positive and rounded to cents.
 */
export function spendByCategory(
  txs: readonly UnifiedTransaction[]
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const tx of txs) {
    if (tx.amount >= 0 || isInternalTransfer(tx)) continue;
    const category: string =
      tx.category ?? classifyTransaction(tx.description, tx.counterparty);
    if (category === "Income" || category === "internal-transfer") continue;
    totals[category] = (totals[category] ?? 0) + Math.abs(tx.amount);
  }
  for (const key of Object.keys(totals)) totals[key] = round2(totals[key]);
  return totals;
}

/** Groups spending per category following §8.6a. */
export function groupCategories(spend: SpendByCategory): CategoryGroups {
  const entries = Object.entries(spend).filter(([, amount]) => amount > 0);
  const total = entries.reduce((s, [, a]) => s + a, 0);
  if (total <= 0) return { total: 0, groups: [] };

  let otherAmount = 0;
  const includes: { category: Category; amount: number }[] = [];
  const kept: { category: Category; amount: number }[] = [];

  for (const [name, amount] of entries) {
    const category = name as Category;
    if (name === "Other") {
      otherAmount += amount;
    } else if (amount / total < FOLD_SHARE) {
      otherAmount += amount;
      includes.push({ category, amount });
    } else {
      kept.push({ category, amount });
    }
  }

  kept.sort((a, b) => b.amount - a.amount);
  while (kept.length + (otherAmount > 0 ? 1 : 0) > MAX_GROUPS) {
    const smallest = kept.pop();
    if (!smallest) break;
    otherAmount += smallest.amount;
    includes.push(smallest);
  }
  includes.sort((a, b) => b.amount - a.amount);

  const toGroup = (
    key: string,
    label: string,
    amount: number,
    members: Category[],
    inc: { category: Category; amount: number }[]
  ): CategoryGroup => {
    const share = amount / total;
    return {
      key,
      label,
      amount: round2(amount),
      share,
      percent: Math.round(share * 100),
      members,
      includes: inc.map((i) => ({ ...i, amount: round2(i.amount) })),
    };
  };

  const groups = kept.map((k) =>
    toGroup(k.category.toLowerCase(), k.category, k.amount, [k.category], [])
  );
  if (otherAmount > 0) {
    groups.push(
      toGroup(
        "other",
        "Other",
        otherAmount,
        ["Other", ...includes.map((i) => i.category)],
        includes
      )
    );
  }

  return { total: round2(total), groups };
}
