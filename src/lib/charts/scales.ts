/**
 * Axis scales for hand-drawn and ECharts charts.
 * Ported from the prototype (`dashboard.html` niceStep / drawBalance).
 */

const MINUS = "−";

export interface AxisDomain {
  readonly lo: number;
  readonly hi: number;
  readonly step: number;
  /** Tick values from lo to hi inclusive. */
  readonly ticks: readonly number[];
}

/** Nice step (1, 2, 2.5, 5 x 10^n) that divides `span` into about `target` intervals. */
export function niceStep(span: number, target: number): number {
  const raw = span / target;
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const s of [1, 2, 2.5, 5, 10]) {
    if (s * mag >= raw) return s * mag;
  }
  return 10 * mag;
}

function buildTicks(lo: number, hi: number, step: number): number[] {
  const ticks: number[] = [];
  const count = Math.round((hi - lo) / step);
  for (let i = 0; i <= count; i++) ticks.push(lo + i * step);
  return ticks;
}

/**
 * Balance-history y domain (DESIGN-SYSTEM §8.6), implemented exactly as the
 * prototype's `drawBalance` does:
 *
 *  - `values` must contain EVERY plotted point of EVERY series (total and all
 *    accounts), so the lowest account line is inside the domain.
 *  - step = niceStep(max - min, 4)
 *  - lo   = max(0, floor((min - 5 % of range) / step) * step)
 *  - if min <= step (lowest balance within one step of zero) or negative:
 *    lo = min(0, floor(min / step) * step), so zero (or the negative) is shown
 *  - hi   = ceil(max / step) * step
 *
 * Demo data (min 6.308,14; max 24.198,06): range 17.890 -> step 5.000 ->
 * domain 5.000..25.000.
 */
export function balanceDomain(values: readonly number[]): AxisDomain {
  if (values.length === 0) return { lo: 0, hi: 1, step: 1, ticks: [0, 1] };
  const mn = Math.min(...values);
  const mx = Math.max(...values);
  const range = mx - mn;
  const step = niceStep(range || Math.abs(mx) || 1, 4);
  let lo = Math.max(0, Math.floor((mn - range * 0.05) / step) * step);
  if (mn <= step) lo = Math.min(0, Math.floor(mn / step) * step);
  let hi = Math.ceil(mx / step) * step;
  if (hi <= lo) hi = lo + step;
  return { lo, hi, step, ticks: buildTicks(lo, hi, step) };
}

/** Domain from zero (bars need a zero baseline); goes below zero only for negatives. */
export function zeroDomain(
  max: number,
  headroom = 0,
  min = 0,
  target = 4
): AxisDomain {
  const top = Math.max(max, 0) * (1 + headroom);
  const bottom = Math.min(min, 0);
  const step = niceStep(top - bottom || 1, target);
  const lo = Math.floor(bottom / step) * step;
  let hi = Math.ceil(top / step) * step;
  if (hi <= lo) hi = lo + step;
  return { lo, hi, step, ticks: buildTicks(lo, hi, step) };
}

const nf1 = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const nf0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });

/** Axis label: "0", "800", "2,5k", "25k"; compact from 1.000. */
export function compactEuro(n: number): string {
  if (n === 0) return "0";
  const sign = n < 0 ? MINUS : "";
  const a = Math.abs(n);
  if (a >= 1000) return sign + nf1.format(a / 1000).replace(/,0$/, "") + "k";
  return sign + nf0.format(a);
}

/**
 * Which category labels to draw so neighbours keep `minGap` px apart.
 * Returns the visible indices, ascending. The stride is ceil(minGap / slotPx);
 * with `keepLast` the stride is anchored at the last label (so the newest
 * period is always labelled), otherwise at the first.
 */
export function thinLabels(
  count: number,
  slotPx: number,
  minGap: number,
  keepLast = true
): number[] {
  if (count <= 0) return [];
  const stride = Math.max(1, Math.ceil(minGap / Math.max(slotPx, 1)));
  const out: number[] = [];
  if (keepLast) {
    for (let i = count - 1; i >= 0; i -= stride) out.push(i);
    out.reverse();
  } else {
    for (let i = 0; i < count; i += stride) out.push(i);
  }
  return out;
}
