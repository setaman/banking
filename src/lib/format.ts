/**
 * Shared de-DE / EUR number formatting helpers.
 *
 * Intl instances are created once at module level and reused, which is
 * considerably cheaper than constructing a new `Intl.NumberFormat` per call.
 */

/** Locale used for all number/currency formatting. */
const LOCALE = "de-DE";

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const signedCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  signDisplay: "always",
});

const wholeCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formats a number as EUR with exactly two fraction digits (e.g. `1.234,50 €`).
 *
 * @param n - Amount in euros.
 * @returns The de-DE formatted currency string.
 */
export function formatCurrency(n: number): string {
  return currencyFormatter.format(n);
}

/**
 * Formats a number as EUR with an explicit sign for every value, including
 * positive ones and zero (e.g. `+1.234,50 €`).
 *
 * @param n - Amount in euros.
 * @returns The de-DE formatted, signed currency string.
 */
export function formatCurrencySigned(n: number): string {
  return signedCurrencyFormatter.format(n);
}

/**
 * Formats a number as EUR without fraction digits (e.g. `1.235 €`).
 *
 * @param n - Amount in euros.
 * @returns The de-DE formatted whole-euro currency string.
 */
export function formatCurrencyWhole(n: number): string {
  return wholeCurrencyFormatter.format(n);
}

/**
 * Compact euro label for chart axes: `€1.2k` for magnitudes of 1000 or more,
 * otherwise a rounded whole value such as `€950`.
 *
 * @param n - Amount in euros.
 * @returns The compact label.
 */
export function formatCurrencyCompact(n: number): string {
  if (Math.abs(n) >= 1000) {
    return `€${(n / 1000).toFixed(1)}k`;
  }
  return `€${n.toFixed(0)}`;
}

const MINUS = "\u2212";
const NBSP = "\u00a0";

const oneDecimalFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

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

/** One-decimal de-DE number with U+2212 minus; never "-0,0". */
function oneDecimal(n: number, sign: boolean): string {
  const rounded = Math.round(Math.abs(n) * 10) / 10;
  const body = oneDecimalFormatter.format(rounded);
  if (rounded === 0) return body;
  if (n < 0) return `${MINUS}${body}`;
  return sign ? `+${body}` : body;
}

/**
 * Formats a percentage with one decimal place and a no-break space before
 * the sign, e.g. `25,7 %`, `+3,0 %`, `−0,5 %`.
 *
 * @param n - Percentage value (already multiplied by 100).
 * @param opts - Set `sign` to prefix positive values with `+`.
 * @returns The formatted percentage string.
 */
export function formatPercent(n: number, opts?: { sign?: boolean }): string {
  return `${oneDecimal(n, Boolean(opts?.sign))}${NBSP}%`;
}

/**
 * Formats percentage points, e.g. `+1,3 pp`, `−1,3 pp`. Signed by default.
 *
 * @param n - Difference in percentage points.
 * @param opts - Set `sign: false` to omit the `+` on positive values.
 */
export function formatPp(n: number, opts?: { sign?: boolean }): string {
  return `${oneDecimal(n, opts?.sign ?? true)}${NBSP}pp`;
}

function toDateParts(
  input: string | Date
): { y: number; m: number; d: number } | null {
  if (typeof input === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(input);
    if (!match) return null;
    return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
  }
  if (Number.isNaN(input.getTime())) return null;
  return {
    y: input.getFullYear(),
    m: input.getMonth() + 1,
    d: input.getDate(),
  };
}

/**
 * Formats a date as `28 Nov 2026` (ISO string or Date; ISO strings are
 * read as calendar dates, without time-zone shifts). Invalid input gives "".
 */
export function formatDate(input: string | Date): string {
  const p = toDateParts(input);
  return p ? `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.y}` : "";
}

/** Formats a date as `28 Nov`. Invalid input gives "". */
export function formatDayMonth(input: string | Date): string {
  const p = toDateParts(input);
  return p ? `${p.d} ${MONTHS_SHORT[p.m - 1]}` : "";
}

/**
 * Formats a date range with an en dash and each year printed once:
 * `5 Dec 2026`, `1–5 Dec 2026`, `6 Sep – 6 Oct 2026`, `6 Dec 2025 – 5 Jan 2026`.
 * `year: false` drops the trailing year, but never when the ends sit in
 * different years. Invalid input gives "".
 */
export function formatDateRange(
  from: Date | string,
  to: Date | string,
  options?: { readonly year?: boolean }
): string {
  const a = toDateParts(from);
  const b = toDateParts(to);
  if (!a || !b) return "";
  const sameYear = a.y === b.y;
  const showYear = options?.year !== false || !sameYear;
  const tail = showYear ? ` ${b.y}` : "";
  if (sameYear && a.m === b.m && a.d === b.d) {
    return `${b.d} ${MONTHS_SHORT[b.m - 1]}${tail}`;
  }
  if (sameYear && a.m === b.m) {
    return `${a.d}\u2013${b.d} ${MONTHS_SHORT[b.m - 1]}${tail}`;
  }
  const start = sameYear
    ? `${a.d} ${MONTHS_SHORT[a.m - 1]}`
    : `${a.d} ${MONTHS_SHORT[a.m - 1]} ${a.y}`;
  return `${start} \u2013 ${b.d} ${MONTHS_SHORT[b.m - 1]}${tail}`;
}

/** Whole-euro projected amount with a tilde, e.g. `~37.877 €`. */
export function formatApproxEuro(n: number): string {
  const rounded = Math.round(n);
  const body = wholeCurrencyFormatter
    .format(Math.abs(rounded))
    .replace(/\s/g, NBSP);
  return `~${rounded < 0 ? MINUS : ""}${body}`;
}

/**
 * Splits an amount for the `.bk-frac` display: `integer` is the sign plus
 * the grouped integer part (`1.096`, `−1.096`), `fraction` the comma,
 * cents and euro sign (`,84 €`).
 */
export function splitMoney(
  n: number,
  opts?: { sign?: boolean }
): { integer: string; fraction: string } {
  const cents = Math.round(Math.abs(n) * 100);
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  const grouped = new Intl.NumberFormat(LOCALE).format(whole);
  const sign =
    n < 0 && cents !== 0 ? MINUS : opts?.sign && cents !== 0 ? "+" : "";
  return { integer: `${sign}${grouped}`, fraction: `,${frac}${NBSP}\u20ac` };
}

/** Formats a duration: `850 ms`, `4,1 s`, `1 min 5 s`. */
export function formatDurationMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}${NBSP}ms`;
  if (ms < 60_000) return `${oneDecimalFormatter.format(ms / 1000)}${NBSP}s`;
  const totalSeconds = Math.round(ms / 1000);
  const min = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return `${min}${NBSP}min${sec ? `${NBSP}${sec}${NBSP}s` : ""}`;
}
