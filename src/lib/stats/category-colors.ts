/**
 * Category -> colour slot binding (DESIGN-SYSTEM §3.8).
 *
 * The binding is fixed and never depends on which categories are visible.
 * Slots map to the CSS tokens `--bk-cat-1..10`, `--bk-cat-other`,
 * `--bk-cat-income` declared in `src/app/globals.css` (and to the Tailwind
 * colours `cat-1..10`, `cat-other`, `cat-income`). No colour values live here.
 */

export type CategorySlot =
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "other"
  | "income";

export const CATEGORY_SLOTS: Readonly<Record<string, CategorySlot>> = {
  Groceries: "1",
  Rent: "2",
  Bills: "3",
  Shopping: "4",
  Dining: "5",
  Transport: "6",
  Entertainment: "7",
  Healthcare: "8",
  Travel: "9",
  Subscriptions: "10",
  Other: "other",
  Income: "income",
};

/** Slot of a category; unknown categories use the neutral "other" slot. */
export function categorySlot(category: string): CategorySlot {
  return CATEGORY_SLOTS[category] ?? "other";
}

/** CSS variable reference, e.g. `var(--bk-cat-1)` or `var(--bk-cat-other)`. */
export function categoryColorVar(category: string): string {
  return `var(--bk-cat-${categorySlot(category)})`;
}

/** Literal class strings so Tailwind's scanner sees every one of them. */
const BG_CLASSES: Readonly<Record<CategorySlot, string>> = {
  "1": "bg-cat-1",
  "2": "bg-cat-2",
  "3": "bg-cat-3",
  "4": "bg-cat-4",
  "5": "bg-cat-5",
  "6": "bg-cat-6",
  "7": "bg-cat-7",
  "8": "bg-cat-8",
  "9": "bg-cat-9",
  "10": "bg-cat-10",
  other: "bg-cat-other",
  income: "bg-cat-income",
};

/** Background utility class for a category, e.g. `bg-cat-1`. */
export function categoryBgClass(category: string): string {
  return BG_CLASSES[categorySlot(category)];
}
