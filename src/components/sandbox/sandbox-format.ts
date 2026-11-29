/**
 * Formatting helpers shared by the Sandbox result components (spec 9.4):
 * signed whole-euro differences, month labels counted from the current month
 * and the German one-decimal "months" figure.
 */

const MINUS = "−";
const NBSP = " ";

const MONTHS_SHORT = [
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

const wholeNumber = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
});
const oneDecimal = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Signed whole euros with a real minus sign: `+31.024 €`, `−18.000 €`, `±0 €`. */
export function formatSignedWhole(n: number): string {
  const rounded = Math.round(n);
  if (rounded === 0) return `±0${NBSP}€`;
  const sign = rounded > 0 ? "+" : MINUS;
  return `${sign}${wholeNumber.format(Math.abs(rounded))}${NBSP}€`;
}

/** Whole euros without a tilde: `24.198 €`. */
export function formatWholeEuro(n: number): string {
  const rounded = Math.round(n);
  return `${rounded < 0 ? MINUS : ""}${wholeNumber.format(Math.abs(rounded))}${NBSP}€`;
}

/** `50,3 months`; never negative. */
export function formatMonthsCover(n: number): string {
  return `${oneDecimal.format(Math.max(0, n))}${NBSP}months`;
}

/** `Nov 2036` for the month `offset` months after `from` (default: today). */
export function monthLabelAt(offset: number, from: Date = new Date()): string {
  const total = from.getMonth() + offset;
  const year = from.getFullYear() + Math.floor(total / 12);
  return `${MONTHS_SHORT[((total % 12) + 12) % 12]} ${year}`;
}

/** Tone of a signed difference: positive, negative or flat (rounds to zero). */
export function differenceTone(n: number): "positive" | "negative" | "flat" {
  const rounded = Math.round(n);
  return rounded > 0 ? "positive" : rounded < 0 ? "negative" : "flat";
}
