/**
 * Change indicators for "vs previous period" figures (DESIGN-SYSTEM §5.4, §8.7).
 *
 * Pure and framework-free: the UI renders arrow + `text` + muted `vsLabel`.
 */

import { formatCurrencyWhole, formatPercent, formatPp } from "@/lib/format";

export interface ChangeInput {
  current: number | null | undefined;
  previous: number | null | undefined;
  /** "amount" = money-like figure (% or absolute €); "rate" = percentage points. */
  kind: "amount" | "rate";
  /** Which direction is good (colour follows meaning, not sign). */
  goodWhen: "up" | "down";
  /** "vs Oct" or "vs 2025" for calendar periods, else "vs previous period". */
  vsLabel: string;
}

export interface ChangeIndicator {
  /** Signed figure without context, e.g. "+1,3 %", "−0,5 %", "+1.036 €", "+1,3 pp". */
  text: string;
  mode: "pct" | "abs" | "pp" | "flat" | "note";
  direction: "up" | "down" | "flat";
  tone: "positive" | "negative" | "muted";
  vsLabel: string;
  /** `text` followed by `vsLabel`, for plain-text use. */
  label: string;
}

const MINUS = "−";
const NBSP = " ";

function isNum(n: number | null | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

/**
 * Computes a change indicator following DESIGN-SYSTEM §5.4 exactly.
 *
 * @returns `null` when there is no previous (or current) data.
 */
export function computeChange(input: ChangeInput): ChangeIndicator | null {
  const { current, previous, kind, goodWhen, vsLabel } = input;
  if (!isNum(current) || !isNum(previous)) return null;

  const diff = current - previous;

  const build = (
    mode: ChangeIndicator["mode"],
    text: string,
    direction: ChangeIndicator["direction"]
  ): ChangeIndicator => {
    let tone: ChangeIndicator["tone"] = "muted";
    if (direction !== "flat") {
      const good =
        (direction === "up" && goodWhen === "up") ||
        (direction === "down" && goodWhen === "down");
      tone = good ? "positive" : "negative";
    }
    return {
      text,
      mode,
      direction,
      tone,
      vsLabel,
      label: `${text} ${vsLabel}`,
    };
  };

  const flat = (unit: "%" | "pp"): ChangeIndicator =>
    build("flat", `±0,0${NBSP}${unit}`, "flat");

  if (kind === "rate") {
    if (Math.abs(diff) < 0.05) return flat("pp");
    return build("pp", formatPp(diff), diff > 0 ? "up" : "down");
  }

  const direction: ChangeIndicator["direction"] =
    diff > 0 ? "up" : diff < 0 ? "down" : "flat";

  const signFlipped = current * previous < 0;
  const tinyPrevious = Math.abs(previous) < 100;
  const pct = tinyPrevious ? null : (diff / Math.abs(previous)) * 100;

  if (pct !== null && !signFlipped && Math.abs(pct) <= 999) {
    if (Math.abs(pct) < 0.05) return flat("%");
    return build("pct", formatPercent(pct, { sign: true }), direction);
  }

  // Absolute change in whole euros.
  const rounded = Math.round(diff);
  if (rounded === 0) return flat("%");
  const abs = formatCurrencyWhole(Math.abs(rounded));
  return build(
    "abs",
    `${rounded > 0 ? "+" : MINUS}${abs}`,
    rounded > 0 ? "up" : "down"
  );
}

/**
 * Neutral note shown instead of a delta when the previous period has no
 * figure to compare with ("No income in previous period"). Never coloured,
 * no arrow, no sign (spec 5.4).
 */
export function noteIndicator(note: string): ChangeIndicator {
  return {
    text: note,
    mode: "note",
    direction: "flat",
    tone: "muted",
    vsLabel: "",
    label: note,
  };
}
