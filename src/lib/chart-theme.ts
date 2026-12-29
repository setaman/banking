/**
 * Chart palette and ECharts option builders (DESIGN-SYSTEM §3.7–3.10, §8.1–8.5).
 *
 * This is the ONLY TypeScript file allowed to contain colour literals.
 * ECharts (canvas/SVG options) cannot read CSS variables, so the palette is
 * mirrored here. Every value below must stay identical to the matching
 * `--bk-*` token in `src/app/globals.css`:
 *
 *   income/spend/net + …Soft  -> --bk-income(-soft), --bk-spend(-soft), --bk-net(-soft)
 *   categories[slot]          -> --bk-cat-1 .. --bk-cat-10, --bk-cat-other, --bk-cat-income
 *   accounts                  -> --bk-account-1, --bk-account-2, --bk-account-total
 *   chrome                    -> --bk-chart-surface/-grid/-axis/-ink/-ink-secondary
 *   text/floating/border/...  -> --bk-text, --bk-floating, --bk-border, --bk-primary, --bk-negative
 *
 * Categorical colours are keyed by slot ("1".."10", "other", "income"); the
 * category -> slot mapping lives in `@/lib/stats/category-colors` (W02) so
 * every surface resolves the same colour for the same category.
 */

import { useMemo } from "react";
import { useTheme } from "next-themes";
import type { EChartsOption } from "echarts";

import { categorySlot } from "@/lib/stats/category-colors";

/** Slot keys of the categorical palette (§3.8). */
export type CategorySlotKey =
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

export interface ChartPalette {
  readonly isDark: boolean;
  /** §3.7 series colours */
  readonly income: string;
  /** Legacy alias of negative; not for spending marks. */
  readonly expense: string;
  /** Azure colour for spending as a quantity (never chart ink). */
  readonly spend: string;
  readonly net: string;
  /** Quieter step of each series; full alpha, clears 3:1 on the surface. */
  readonly incomeSoft: string;
  readonly spendSoft: string;
  readonly netSoft: string;
  /** Semantic "worse" colour. */
  readonly negative: string;
  readonly primary: string;
  /** §3.8, keyed by slot */
  readonly categories: Readonly<Record<CategorySlotKey, string>>;
  /** §3.9 */
  readonly accounts: {
    readonly first: string;
    readonly second: string;
    readonly total: string;
  };
  /** §3.10 */
  readonly chrome: {
    readonly surface: string;
    readonly grid: string;
    readonly axis: string;
    readonly ink: string;
    readonly inkSecondary: string;
  };
  /** Text and floating surfaces (tooltips) */
  readonly text: string;
  readonly floating: string;
  readonly border: string;
  readonly panelAlt: string;
}

const DARK: ChartPalette = {
  isDark: true,
  income: "#34D399",
  expense: "#F87171",
  spend: "#67AAED",
  net: "#9B85FD",
  incomeSoft: "#339573",
  spendSoft: "#4E7AAA",
  netSoft: "#6F62B5",
  negative: "#F87171",
  primary: "#9B85FD",
  categories: {
    "1": "#06B6D4",
    "2": "#EF4444",
    "3": "#FBBF24",
    "4": "#EC4899",
    "5": "#8B5CF6",
    "6": "#22C55E",
    "7": "#F97316",
    "8": "#3B82F6",
    "9": "#84CC16",
    "10": "#D4A56E",
    other: "#78716C",
    income: "#34D399",
  },
  accounts: { first: "#34D399", second: "#38BDF8", total: "#7C5CFC" },
  chrome: {
    surface: "#161822",
    grid: "#262838",
    axis: "#3A4050",
    ink: "#8891A5",
    inkSecondary: "#6B7580",
  },
  text: "#EDEFF5",
  floating: "#1E2236",
  border: "#262838",
  panelAlt: "#1E2030",
};

const LIGHT: ChartPalette = {
  isDark: false,
  income: "#047857",
  expense: "#DC2626",
  spend: "#2266A4",
  net: "#6344E0",
  incomeSoft: "#649F86",
  spendSoft: "#6793C1",
  netSoft: "#8A82EE",
  negative: "#DC2626",
  primary: "#6344E0",
  categories: {
    "1": "#0891B2",
    "2": "#DC2626",
    "3": "#D97706",
    "4": "#BE185D",
    "5": "#7C3AED",
    "6": "#16A34A",
    "7": "#EA580C",
    "8": "#2563EB",
    "9": "#65A30D",
    "10": "#A67B4B",
    other: "#57534E",
    income: "#047857",
  },
  accounts: { first: "#047857", second: "#0284C7", total: "#6344E0" },
  chrome: {
    surface: "#FFFFFF",
    grid: "#EDEEF3",
    axis: "#C2C6CC",
    ink: "#565E75",
    inkSecondary: "#78808E",
  },
  text: "#0C0E16",
  floating: "#FFFFFF",
  border: "#D8DAE0",
  panelAlt: "#F0F1F5",
};

export function getPalette(isDark: boolean): ChartPalette {
  return isDark ? DARK : LIGHT;
}

/** Colour of a category on every chart surface (via the shared slot map). */
export function getCategoryColor(
  category: string,
  palette: ChartPalette
): string {
  return palette.categories[categorySlot(category)];
}

/** Active palette following the resolved theme (dark until resolved). */
export function useChartTheme(): { palette: ChartPalette; isDark: boolean } {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const palette = useMemo(() => getPalette(isDark), [isDark]);
  return { palette, isDark };
}

const FONT_FAMILY = "DM Sans, sans-serif";

/** §8.1 global config. */
export function baseOption(palette: ChartPalette): EChartsOption {
  return {
    backgroundColor: "transparent",
    textStyle: {
      fontFamily: FONT_FAMILY,
      fontSize: 11,
      color: palette.chrome.inkSecondary,
    },
    grid: gridStyle(),
    animation: false,
  };
}

/** §8.1 grid: left 48, right 16, top 16, bottom 32, no containLabel. */
export function gridStyle(
  overrides: Partial<{
    left: number;
    right: number;
    top: number;
    bottom: number;
  }> = {}
): {
  left: number;
  right: number;
  top: number;
  bottom: number;
  containLabel: false;
} {
  return {
    left: 48,
    right: 16,
    top: 16,
    bottom: 32,
    containLabel: false,
    ...overrides,
  };
}

/**
 * §8.2 axis styles. Y: grid lines only (no axis line, no ticks); X: 1px axis
 * line, no ticks. Never dual-axis.
 */
export function axisStyle(
  palette: ChartPalette,
  kind: "x" | "y"
): Record<string, unknown> {
  const label = {
    color: palette.chrome.inkSecondary,
    fontSize: 11,
    fontFamily: FONT_FAMILY,
    fontVariantNumeric: "tabular-nums",
  };
  if (kind === "y") {
    return {
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: {
        show: true,
        lineStyle: { color: palette.chrome.grid, width: 1, type: "solid" },
      },
      axisLabel: { ...label, align: "right" },
    };
  }
  return {
    axisLine: {
      show: true,
      lineStyle: { color: palette.chrome.axis, width: 1 },
    },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: label,
  };
}

/** §8.4 tooltip. */
export function tooltipStyle(palette: ChartPalette): Record<string, unknown> {
  return {
    backgroundColor: palette.floating,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: [8, 12],
    textStyle: {
      fontFamily: FONT_FAMILY,
      fontSize: 12,
      color: palette.text,
    },
    extraCssText: "box-shadow: none;",
  };
}

/**
 * §8.4 column hover band, shared by the bar charts. `z: 1` keeps it behind the
 * series (ECharts defaults to 50, on top of the bars). Same look as
 * `.bk-chart-band` of the hand-drawn charts.
 */
export function shadowPointer(palette: ChartPalette): Record<string, unknown> {
  return {
    type: "shadow",
    z: 1,
    shadowStyle: { color: palette.panelAlt, opacity: 0.6 },
  };
}

/** §8.5 legend: 8px circle + 11px label; only for 2+ series. */
export function legendStyle(palette: ChartPalette): Record<string, unknown> {
  return {
    icon: "circle",
    itemWidth: 8,
    itemHeight: 8,
    itemGap: 16,
    textStyle: {
      color: palette.chrome.ink,
      fontSize: 11,
      fontFamily: FONT_FAMILY,
    },
  };
}

const MINUS = "−";
const NBSP = " ";
const euroFormat = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "1.234,56 €" with a real minus sign and NBSP before the euro sign. */
export function formatTooltipEuro(value: number): string {
  const body = euroFormat.format(Math.abs(value));
  return `${value < 0 ? MINUS : ""}${body}${NBSP}€`;
}

interface TooltipParam {
  readonly marker?: string;
  readonly seriesName?: string;
  readonly name?: string;
  readonly value?: unknown;
  readonly axisValueLabel?: string;
}

function numericValue(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (Array.isArray(value)) {
    const last: unknown = value[value.length - 1];
    return typeof last === "number" ? last : null;
  }
  return null;
}

/** ECharts tooltip formatter: heading plus one "marker name  amount" row per series. */
export function monetaryTooltipFormatter(params: unknown): string {
  const list = (Array.isArray(params) ? params : [params]) as TooltipParam[];
  if (list.length === 0) return "";
  const heading = list[0].axisValueLabel ?? list[0].name ?? "";
  const rows = list
    .map((p) => {
      const v = numericValue(p.value);
      if (v === null) return "";
      return `<div style="display:flex;justify-content:space-between;gap:16px;font-variant-numeric:tabular-nums">
<span>${p.marker ?? ""}${p.seriesName ?? ""}</span><span>${formatTooltipEuro(v)}</span></div>`;
    })
    .join("");
  return heading
    ? `<div style="margin-bottom:4px">${heading}</div>${rows}`
    : rows;
}
