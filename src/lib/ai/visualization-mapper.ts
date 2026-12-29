/**
 * Pure mapping from a validated `VisualizationSpec` to ECharts options and
 * to the plain data the assistant shows next to a chart (spec 9.5, 8.x).
 *
 * Colours come only from the shared chart palette (`@/lib/chart-theme`);
 * a spec never carries a colour and any such field is ignored. Spending
 * columns use the azure spend colour, with the month the question is about
 * in the series colour (others in its `*Soft` step) and the only value label; an average line
 * covers complete months only (spec 5.5). Pie specs are not drawn as pies
 * (spec 8.8): `pieSpecToGroups` feeds the shared category bar instead.
 */
import type { EChartsOption } from "echarts";

import type { VisualizationSpec } from "@/lib/ai/visualization";
import type { MeasuredSize } from "@/components/charts/use-measured-size";
import {
  shadowPointer,
  tooltipStyle,
  type ChartPalette,
} from "@/lib/chart-theme";
import { compactEuro, zeroDomain } from "@/lib/charts/scales";
import { formatCurrency } from "@/lib/format";
import {
  groupCategories,
  type CategoryGroup,
} from "@/lib/stats/category-groups";

export type BarChartSpec = Extract<VisualizationSpec, { type: "bar" }>;
export type LineChartSpec = Extract<VisualizationSpec, { type: "line" }>;
export type PieChartSpec = Extract<VisualizationSpec, { type: "pie" }>;
export type StatSpec = Extract<VisualizationSpec, { type: "stat" }>;
export type TableSpec = Extract<VisualizationSpec, { type: "table" }>;

/** Every numeric series in assistant charts is monetary: de-DE EUR. */
export const formatEur = formatCurrency;

/**
 * Escapes a string for an ECharts HTML tooltip. Labels come from the model
 * and may echo transaction text, so they are never trusted.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "Nov so far" is shortened on the axis; the data view keeps the full label. */
const SO_FAR = /,?\s*so far$/i;

const FONT_FAMILY = "DM Sans, sans-serif";

// ---------------------------------------------------------------------------
// Month detection (focus month and average over complete months)
// ---------------------------------------------------------------------------

const MONTH_NAMES = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
] as const;

interface MonthRef {
  readonly month: number;
  readonly year: number | null;
}

/** "Aug", "August 2026", "Nov 2026, so far", "2026-08" -> month (and year). */
function parseMonth(label: string): MonthRef | null {
  const iso = /^(\d{4})-(\d{2})(?:\b|$)/.exec(label.trim());
  if (iso) {
    const month = Number(iso[2]) - 1;
    return month >= 0 && month < 12 ? { month, year: Number(iso[1]) } : null;
  }
  const named = /^([A-Za-z]{3,9})\.?(?:[\s,'-]+(\d{4}))?(?=$|[\s,(])/.exec(
    label.trim()
  );
  if (!named) return null;
  const month = MONTH_NAMES.indexOf(
    named[1].slice(0, 3).toLowerCase() as (typeof MONTH_NAMES)[number]
  );
  if (month < 0) return null;
  // Reject words that merely start like a month ("Mark", "Marketing").
  const word = named[1].toLowerCase();
  const full = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ][month];
  if (word.length > 3 && !full.startsWith(word) && word !== "sept") {
    return null;
  }
  return { month, year: named[2] ? Number(named[2]) : null };
}

function sameMonth(a: MonthRef, b: MonthRef): boolean {
  if (a.month !== b.month) return false;
  return a.year === null || b.year === null || a.year === b.year;
}

export interface BarAnalysis {
  /** Index of the month the question is about, or null (not a month chart). */
  readonly focusIndex: number | null;
  /** Mean of the complete months, or null. */
  readonly average: {
    readonly value: number;
    /** "Jun to Oct" */
    readonly span: string;
  } | null;
}

const NO_ANALYSIS: BarAnalysis = { focusIndex: null, average: null };

/**
 * Finds the focus month and the complete-month average of a single-series
 * monthly bar spec. The focus is the month named in the title, else the last
 * column. The current month ("so far") never enters the average.
 */
export function analyseBarSpec(
  spec: BarChartSpec,
  today: Date = new Date()
): BarAnalysis {
  const hasSeries2 = spec.data.some((d) => d.value2 !== undefined);
  if (hasSeries2 || spec.stacked || spec.data.length < 3) return NO_ANALYSIS;

  const refs = spec.data.map((d) => parseMonth(d.label));
  if (refs.some((r) => r === null)) return NO_ANALYSIS;
  const months = refs as MonthRef[];

  const named = spec.title
    ? months.findIndex((m) => {
        const re = new RegExp(`\\b${MONTH_NAMES[m.month]}[a-z]*\\b`, "i");
        return re.test(spec.title ?? "");
      })
    : -1;
  const focusIndex = named >= 0 ? named : spec.data.length - 1;

  const now: MonthRef = { month: today.getMonth(), year: today.getFullYear() };
  const complete: number[] = [];
  spec.data.forEach((d, i) => {
    const isCurrent =
      /so far/i.test(d.label) ||
      (sameMonth(months[i], now) &&
        (months[i].year !== null || i === spec.data.length - 1));
    if (!isCurrent) complete.push(i);
  });
  if (complete.length < 2) return { focusIndex, average: null };

  const value =
    complete.reduce((s, i) => s + spec.data[i].value, 0) / complete.length;
  const first = spec.data[complete[0]].label;
  const last = spec.data[complete[complete.length - 1]].label;
  return { focusIndex, average: { value, span: `${first} to ${last}` } };
}

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function axisCommon(palette: ChartPalette): {
  readonly label: Record<string, unknown>;
} {
  return {
    label: {
      color: palette.chrome.inkSecondary,
      fontSize: 11,
      fontFamily: FONT_FAMILY,
    },
  };
}

function yAxisFor(
  palette: ChartPalette,
  values: readonly number[]
): Record<string, unknown> {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const domain = zeroDomain(max, 0.06, min, 4);
  return {
    type: "value",
    min: domain.lo,
    max: domain.hi,
    interval: domain.step,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      show: true,
      lineStyle: { color: palette.chrome.grid, width: 1, type: "solid" },
    },
    axisLabel: {
      ...axisCommon(palette).label,
      align: "right",
      margin: 6,
      formatter: (v: number) => compactEuro(v),
    },
  };
}

function xAxisFor(
  palette: ChartPalette,
  labels: readonly string[],
  boundaryGap: boolean,
  focusIndex: number | null
): Record<string, unknown> {
  const dense = labels.length > 8;
  return {
    type: "category",
    data: labels,
    boundaryGap,
    axisLine: {
      show: true,
      lineStyle: { color: palette.chrome.axis, width: 1 },
    },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: {
      ...axisCommon(palette).label,
      margin: 6,
      hideOverlap: true,
      interval: dense ? "auto" : 0,
      formatter: (value: string, index: number) =>
        index === focusIndex
          ? `{now|${value.replace(SO_FAR, "")}}`
          : value.replace(SO_FAR, ""),
      rich: { now: { color: palette.text, fontWeight: 500, fontSize: 11 } },
    },
  };
}

interface TooltipParam {
  readonly axisValueLabel?: string;
  readonly name?: string;
  readonly seriesName?: string;
  readonly color?: string;
  readonly value?: unknown;
}

function axisTooltip(palette: ChartPalette, shape: "bar" | "line"): object {
  return {
    trigger: "axis",
    axisPointer:
      shape === "bar"
        ? shadowPointer(palette)
        : { type: "line", lineStyle: { color: palette.chrome.axis } },
    ...tooltipStyle(palette),
    formatter: (params: TooltipParam | TooltipParam[]): string => {
      const list = Array.isArray(params) ? params : [params];
      if (list.length === 0) return "";
      const label = escapeHtml(
        String(list[0].axisValueLabel ?? list[0].name ?? "")
      );
      const rows = list
        .map((p) => {
          const name = escapeHtml(String(p.seriesName ?? ""));
          const raw = Array.isArray(p.value) ? p.value[1] : p.value;
          return `<div style="display:flex;align-items:center;gap:8px;margin-top:4px;"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${p.color};"></span><span style="flex:1;">${name}</span><span style="font-weight:500;font-variant-numeric:tabular-nums;">${formatEur(Number(raw))}</span></div>`;
        })
        .join("");
      return `<div style="font-weight:500;">${label}</div>${rows}`;
    },
  };
}

function seriesColors(palette: ChartPalette): readonly [string, string] {
  return [palette.spend, palette.primary];
}

function legendFor(
  palette: ChartPalette,
  show: boolean
): EChartsOption["legend"] {
  return show
    ? {
        show: true,
        bottom: 0,
        icon: "roundRect",
        itemWidth: 8,
        itemHeight: 8,
        textStyle: {
          color: palette.chrome.ink,
          fontSize: 11,
          fontFamily: FONT_FAMILY,
        },
      }
    : { show: false };
}

// ---------------------------------------------------------------------------
// Bar chart
// ---------------------------------------------------------------------------

export function buildBarChartOption(
  spec: BarChartSpec,
  palette: ChartPalette,
  size: MeasuredSize,
  analysis: BarAnalysis = analyseBarSpec(spec)
): EChartsOption {
  const labels = spec.data.map((d) => d.label);
  const hasSeries2 = spec.data.some((d) => d.value2 !== undefined);
  const [c1, c2] = seriesColors(palette);
  const { focusIndex, average } = analysis;
  const allValues = spec.data.flatMap((d) => [d.value, d.value2 ?? 0]);
  const stackedTotals = spec.data.map((d) => d.value + (d.value2 ?? 0));
  const scaleValues = [
    ...(spec.stacked ? stackedTotals : allValues),
    ...(average ? [average.value] : []),
  ];

  const gridLeft = 30;
  const gridRight = average ? 30 : 16;
  const slot = (size.width - gridLeft - gridRight) / spec.data.length;
  // The value label is centred on its column: shift it left where it would
  // leave the plot and cover the "avg" label (about 6px a glyph).
  const labelShift = (text: string, i: number): number =>
    Math.min(0, slot * (spec.data.length - i - 0.5) - text.length * 3);

  const round = spec.stacked ? 0 : 3;
  const softOf = (color: string): string =>
    color === palette.spend ? palette.spendSoft : palette.netSoft;
  const makeSeries = (
    name: string,
    values: readonly number[],
    color: string,
    primary: boolean
  ): Record<string, unknown> => ({
    name,
    type: "bar",
    stack: spec.stacked ? "total" : undefined,
    barMaxWidth: 24,
    // Legend swatch. The data items below set their own bar colour.
    itemStyle: { color },
    emphasis: { disabled: true },
    data: values.map((v, i) => ({
      value: v,
      itemStyle: {
        color: focusIndex !== null && i !== focusIndex ? softOf(color) : color,
        opacity: 1,
        borderRadius: v >= 0 ? [round, round, 0, 0] : [0, 0, round, round],
      },
      label:
        primary && focusIndex === i
          ? {
              show: true,
              position: v >= 0 ? "top" : "bottom",
              formatter: formatEur(v),
              offset: [labelShift(formatEur(v), i), 0],
              color: palette.text,
              fontSize: 11,
              fontWeight: 500,
              fontFamily: FONT_FAMILY,
              // Outline in the card colour: the average line may pass behind.
              textBorderColor: palette.chrome.surface,
              textBorderWidth: 4,
            }
          : { show: false },
    })),
    markLine:
      primary && average
        ? {
            silent: true,
            // Behind the bars and their labels (z 2). z2 keeps it above the
            // hover band, which shares z 1.
            z: 1,
            z2: 1,
            symbol: "none",
            animation: false,
            lineStyle: { color: palette.text, width: 1.5, type: [4, 3] },
            label: {
              show: true,
              position: "end",
              formatter: "avg",
              color: palette.text,
              fontSize: 11,
              fontWeight: 500,
              fontFamily: FONT_FAMILY,
            },
            data: [{ yAxis: average.value }],
          }
        : undefined,
  });

  const series = [
    makeSeries(
      spec.seriesName ?? spec.yLabel ?? "Value",
      spec.data.map((d) => d.value),
      c1,
      true
    ),
    ...(hasSeries2
      ? [
          makeSeries(
            spec.series2Name ?? "Value 2",
            spec.data.map((d) => d.value2 ?? 0),
            c2,
            false
          ),
        ]
      : []),
  ];

  return {
    backgroundColor: "transparent",
    animation: false,
    textStyle: { fontFamily: FONT_FAMILY, fontSize: 11 },
    grid: {
      left: gridLeft,
      right: gridRight,
      top: 20,
      bottom: hasSeries2 ? 44 : 22,
      containLabel: false,
    },
    tooltip: axisTooltip(palette, "bar") as EChartsOption["tooltip"],
    legend: legendFor(palette, hasSeries2),
    xAxis: xAxisFor(palette, labels, true, focusIndex) as never,
    yAxis: yAxisFor(palette, scaleValues) as never,
    series: series as never,
  };
}

// ---------------------------------------------------------------------------
// Line chart (never smoothed: a curve would invent values between points)
// ---------------------------------------------------------------------------

export function buildLineChartOption(
  spec: LineChartSpec,
  palette: ChartPalette,
  _size: MeasuredSize
): EChartsOption {
  const labels = spec.data.map((d) => d.label);
  const hasSeries2 = spec.data.some((d) => d.value2 !== undefined);
  const [c1, c2] = [palette.primary, palette.spend];
  const sparse = spec.data.length <= 12;

  const makeSeries = (
    name: string,
    values: readonly number[],
    color: string
  ): Record<string, unknown> => ({
    name,
    type: "line",
    data: values,
    stack: spec.stacked ? "total" : undefined,
    smooth: false,
    showSymbol: sparse,
    symbol: "circle",
    symbolSize: 6,
    lineStyle: { width: 2, color },
    itemStyle: { color },
    areaStyle: spec.stacked ? { color, opacity: 0.12 } : undefined,
    emphasis: { disabled: false, focus: "none" },
  });

  const series = [
    makeSeries(
      spec.seriesName ?? spec.yLabel ?? "Value",
      spec.data.map((d) => d.value),
      c1
    ),
    ...(hasSeries2
      ? [
          makeSeries(
            spec.series2Name ?? "Value 2",
            spec.data.map((d) => d.value2 ?? 0),
            c2
          ),
        ]
      : []),
  ];

  const values = spec.stacked
    ? spec.data.map((d) => d.value + (d.value2 ?? 0))
    : spec.data.flatMap((d) => [d.value, d.value2 ?? d.value]);

  return {
    backgroundColor: "transparent",
    animation: false,
    textStyle: { fontFamily: FONT_FAMILY, fontSize: 11 },
    grid: {
      left: 30,
      right: 16,
      top: 20,
      bottom: hasSeries2 ? 44 : 22,
      containLabel: false,
    },
    tooltip: axisTooltip(palette, "line") as EChartsOption["tooltip"],
    legend: legendFor(palette, hasSeries2),
    xAxis: xAxisFor(palette, labels, false, null) as never,
    yAxis: yAxisFor(palette, values) as never,
    series: series as never,
  };
}

// ---------------------------------------------------------------------------
// Pie -> category bar groups (spec 8.8: no pie outside the spending panel)
// ---------------------------------------------------------------------------

/**
 * Groups a pie spec for the shared `CategoryBar`: same folding rules and the
 * same category colours as the dashboard. Non-positive values are dropped.
 */
export function pieSpecToGroups(spec: PieChartSpec): CategoryGroup[] {
  const totals: Record<string, number> = {};
  for (const d of spec.data) {
    if (!(d.value > 0) || !Number.isFinite(d.value)) continue;
    totals[d.label] = (totals[d.label] ?? 0) + d.value;
  }
  return groupCategories(totals).groups;
}

// ---------------------------------------------------------------------------
// "View data" and accessible description
// ---------------------------------------------------------------------------

export interface ViewData {
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
  /** Footer cells aligned with `columns` (the Average row). */
  readonly footer?: readonly string[];
}

export function buildViewData(
  spec: BarChartSpec | LineChartSpec | PieChartSpec,
  analysis: BarAnalysis = NO_ANALYSIS
): ViewData {
  if (spec.type === "pie") {
    return {
      columns: ["Category", "Amount"],
      rows: spec.data.map((d) => [d.label, formatEur(d.value)]),
    };
  }
  const hasSeries2 = spec.data.some((d) => d.value2 !== undefined);
  const columns = [
    spec.xLabel ?? "Label",
    spec.seriesName ?? spec.yLabel ?? "Value",
    ...(hasSeries2 ? [spec.series2Name ?? "Value 2"] : []),
  ];
  const rows = spec.data.map((d) => [
    d.label,
    formatEur(d.value),
    ...(hasSeries2 ? [d.value2 !== undefined ? formatEur(d.value2) : ""] : []),
  ]);
  const average = analysis.average;
  return {
    columns,
    rows,
    footer: average
      ? [
          `Average, ${average.span}`,
          formatEur(average.value),
          ...(hasSeries2 ? [""] : []),
        ]
      : undefined,
  };
}

/** Screen-reader description of a chart spec (values included). */
export function describeChart(
  spec: BarChartSpec | LineChartSpec | PieChartSpec,
  analysis: BarAnalysis = NO_ANALYSIS
): string {
  const kind = spec.type === "line" ? "Line chart" : "Column chart";
  const points = spec.data
    .map((d) => {
      const second =
        "value2" in d && d.value2 !== undefined
          ? ` / ${formatEur(d.value2)}`
          : "";
      return `${d.label} ${formatEur(d.value)}${second}`;
    })
    .join(", ");
  const avg = analysis.average
    ? `. Average, ${analysis.average.span}, ${formatEur(analysis.average.value)}`
    : "";
  return `${spec.title ?? kind}: ${points}${avg}.`;
}

/** Short meta line next to the title ("Jun to Nov 2026"), or null. */
export function describeSpan(
  spec: BarChartSpec | LineChartSpec
): string | null {
  if (spec.data.length < 3) return null;
  return `${spec.data[0].label} to ${spec.data[spec.data.length - 1].label}`;
}
