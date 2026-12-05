"use client";

import { useCallback, useMemo } from "react";
import type { EChartsOption } from "echarts";

import { ChartLegend } from "@/components/charts/chart-legend";
import { ThemedChart } from "@/components/charts/themed-chart";
import { useMeasuredSize } from "@/components/charts/use-measured-size";
import { Panel } from "@/components/shared/panel";
import {
  axisStyle,
  baseOption,
  gridStyle,
  monetaryTooltipFormatter,
  tooltipStyle,
  type CategorySlotKey,
  type ChartPalette,
} from "@/lib/chart-theme";
import { balanceDomain, compactEuro } from "@/lib/charts/scales";
import { resolveCollisions } from "@/lib/charts/label-collision";
import { formatCurrencyWhole, formatDate } from "@/lib/format";
import {
  GRANULARITY_NOUN,
  bucketAxisLabel,
  bucketsSpanYears,
  bucketsRangeLabel,
  bucketLabelSlot,
  type BucketBalance,
  type ChartGranularity,
} from "@/lib/stats/chart-buckets";
import type { DashboardAccount } from "@/lib/stats/dashboard";

export interface BalanceHistoryCardProps {
  /** End-of-bucket balances, oldest first (`chartBalances`: exactly the selected period). */
  readonly balances: readonly BucketBalance[];
  readonly granularity: ChartGranularity | null;
  readonly accounts: readonly DashboardAccount[];
  /** Account filter; a single account draws one line. */
  readonly selectedAccountId?: string | null;
}

const LEFT = 40;
const TOP = 10;
const BOTTOM = 24;
/** End-label slot: sized to the longest "Name amount" label, within these bounds. */
const LABEL_W_MIN = 118;
const LABEL_W_MAX = 176;
const NO_LABEL_RIGHT = 12;
const END_LABEL_FONT = "500 11px DM Sans, sans-serif";
/** Plot narrower than this (with labels reserved) drops the end labels. */
const MIN_PLOT_FOR_LABELS = 240;
/** Extra categories beyond the two account hues use the categorical slots. */
const EXTRA_SLOTS: readonly CategorySlotKey[] = ["3", "4", "5", "6", "7", "8"];

interface SeriesDef {
  readonly key: string;
  readonly name: string;
  readonly values: readonly number[];
  readonly color: (palette: ChartPalette) => string;
  readonly cssColor: string;
  readonly width: number;
  readonly radius: number;
}

function accountStyle(index: number): {
  color: (p: ChartPalette) => string;
  css: string;
} {
  if (index === 0)
    return { color: (p) => p.accounts.first, css: "var(--bk-account-1)" };
  if (index === 1)
    return { color: (p) => p.accounts.second, css: "var(--bk-account-2)" };
  const slot = EXTRA_SLOTS[(index - 2) % EXTRA_SLOTS.length];
  return { color: (p) => p.categories[slot], css: `var(--bk-cat-${slot})` };
}

function buildSeries(
  monthEnds: readonly BucketBalance[],
  accounts: readonly DashboardAccount[],
  selectedAccountId: string | null | undefined
): SeriesDef[] {
  const selectedIndex = selectedAccountId
    ? accounts.findIndex((a) => a.id === selectedAccountId)
    : -1;
  const accountSeries = (a: DashboardAccount, index: number): SeriesDef => {
    const style = accountStyle(index);
    return {
      key: a.id,
      name: a.name,
      values: monthEnds.map((m) => m.byAccount[a.id] ?? 0),
      color: style.color,
      cssColor: style.css,
      width: 1.5,
      radius: 3,
    };
  };

  if (selectedIndex >= 0) {
    return [accountSeries(accounts[selectedIndex], selectedIndex)];
  }
  if (accounts.length <= 1) {
    const only = accounts[0];
    if (only) return [accountSeries(only, 0)];
    return [
      {
        key: "total",
        name: "Total",
        values: monthEnds.map((m) => m.total),
        color: (p) => p.accounts.total,
        cssColor: "var(--bk-account-total)",
        width: 2.5,
        radius: 4,
      },
    ];
  }
  return [
    {
      key: "total",
      name: "Total",
      values: monthEnds.map((m) => m.total),
      color: (p) => p.accounts.total,
      cssColor: "var(--bk-account-total)",
      width: 2.5,
      radius: 4,
    },
    ...accounts.map(accountSeries),
  ];
}

let measureCtx: CanvasRenderingContext2D | null | undefined;

/** Text width in px at the label font; a generous estimate without a canvas. */
function textWidth(text: string): number {
  if (measureCtx === undefined) {
    measureCtx =
      typeof document === "undefined"
        ? null
        : document.createElement("canvas").getContext("2d");
    if (measureCtx) measureCtx.font = END_LABEL_FONT;
  }
  return measureCtx ? measureCtx.measureText(text).width : text.length * 6;
}

/**
 * "Name 12.500 €" that fits the label slot: the name is shortened with an
 * ellipsis, the amount never is.
 */
function endLabelText(name: string, value: number, labelW: number): string {
  const amount = formatCurrencyWhole(value);
  const fits = (n: string): boolean =>
    textWidth(`${n} ${amount}`) <= labelW - 10;
  if (fits(name)) return `${name} ${amount}`;
  let shown = name;
  while (shown.length > 1 && !fits(`${shown}…`)) shown = shown.slice(0, -1);
  return `${shown}… ${amount}`;
}

/** Reserved right-hand width so the full account name plus value fits. */
function labelSlotWidth(series: readonly SeriesDef[]): number {
  const widest = series.reduce((max, s) => {
    const last = s.values[s.values.length - 1] ?? 0;
    return Math.max(max, textWidth(`${s.name} ${formatCurrencyWhole(last)}`));
  }, 0);
  return Math.min(LABEL_W_MAX, Math.max(LABEL_W_MIN, Math.ceil(widest) + 14));
}

function hasEndLabels(
  seriesCount: number,
  width: number,
  labelW: number
): boolean {
  return seriesCount > 1 && width - LEFT - labelW >= MIN_PLOT_FOR_LABELS;
}

/** Tooltip heading: the date the balance is measured at. */
function balanceHeading(b: BucketBalance): string {
  return b.granularity === "day"
    ? formatDate(b.to)
    : `End of ${GRANULARITY_NOUN[b.granularity]}, ${formatDate(b.to)}`;
}

/**
 * Balance history (spec 8.6): ECharts lines at the measured size. The y domain
 * comes from `balanceDomain` (non-zero minimum, so no area fill). End labels
 * are `graphic` elements positioned by the collision pass with leader lines;
 * below 240px plot width they give way to a value legend under the card head.
 */
export function BalanceHistoryCard({
  balances: monthEnds,
  granularity,
  accounts,
  selectedAccountId,
}: BalanceHistoryCardProps): React.JSX.Element {
  const [bodyRef, bodySize] = useMeasuredSize<HTMLDivElement>();
  const series = useMemo(
    () => buildSeries(monthEnds, accounts, selectedAccountId),
    [monthEnds, accounts, selectedAccountId]
  );
  const lastIndex = monthEnds.length - 1;

  const buildOption = useCallback(
    (palette: ChartPalette, size: { width: number; height: number }) => {
      const n = monthEnds.length;
      const labelW = labelSlotWidth(series);
      const endLabels = hasEndLabels(series.length, size.width, labelW);
      const right = endLabels ? labelW : NO_LABEL_RIGHT;
      const plotW = Math.max(size.width - LEFT - right, 1);

      const domain = balanceDomain(series.flatMap((s) => s.values));
      // Inset the first point 12px from the y axis, like the prototype.
      const inset = n > 1 ? (12 * (n - 1)) / Math.max(plotW - 12, 1) : 0;
      const span = Math.max(n - 1 + inset, 1);
      const px = (i: number): number => LEFT + ((i + inset) / span) * plotW;
      const py = (v: number): number =>
        TOP + ((domain.hi - v) / (domain.hi - domain.lo)) * plotH;
      // Every bucket label when they fit, otherwise every n-th one, counted
      // back from the last bucket so the selected end always keeps its label.
      const step = Math.max(
        1,
        Math.ceil(
          bucketLabelSlot(monthEnds[0]?.granularity ?? "month") /
            Math.max(plotW / Math.max(n - 1, 1), 1)
        )
      );
      const shownIdx = monthEnds
        .map((_, i) => i)
        .filter((i) => (lastIndex - i) % step === 0);
      const multiYear = bucketsSpanYears(monthEnds);
      const labelOf = (i: number): string =>
        bucketAxisLabel(monthEnds, i, i === shownIdx[0]);
      const bottom = multiYear ? BOTTOM + 14 : BOTTOM;
      const plotH = size.height - TOP - bottom;

      const graphic: Record<string, unknown>[] = [];
      if (endLabels && lastIndex >= 0) {
        const targets = series.map((s) => ({
          target: py(s.values[lastIndex]),
        }));
        const placed = resolveCollisions(targets, 14, {
          min: TOP,
          max: size.height - bottom - 2,
        });
        const dotX = px(lastIndex);
        const textX = dotX + 10;
        series.forEach((s, i) => {
          const p = placed[i];
          if (p.leader) {
            graphic.push({
              type: "line",
              silent: true,
              shape: {
                x1: dotX + 4,
                y1: p.target,
                x2: textX - 2,
                y2: p.position,
              },
              style: { stroke: palette.chrome.axis, lineWidth: 1 },
            });
          }
          graphic.push({
            type: "text",
            silent: true,
            x: textX,
            y: p.position,
            style: {
              text: endLabelText(s.name, s.values[lastIndex], labelW),
              fill: palette.chrome.ink,
              font: END_LABEL_FONT,
              textVerticalAlign: "middle",
            },
          });
        });
      }

      const option: EChartsOption = {
        ...baseOption(palette),
        grid: gridStyle({ left: LEFT, right, top: TOP, bottom }),
        tooltip: {
          ...tooltipStyle(palette),
          trigger: "axis",
          axisPointer: {
            type: "line",
            lineStyle: { color: palette.chrome.axis, width: 1 },
          },
          formatter: (params: unknown): string => {
            const list = Array.isArray(params) ? params : [params];
            const first = list[0] as { value?: unknown } | undefined;
            const idx = Array.isArray(first?.value)
              ? Number(first.value[0])
              : -1;
            const m = monthEnds[idx];
            const heading = m ? balanceHeading(m) : "";
            return monetaryTooltipFormatter(
              list.map((p) => ({
                ...(p as object),
                axisValueLabel: heading,
                value: Array.isArray((p as { value?: unknown }).value)
                  ? ((p as { value: unknown[] }).value[1] as number)
                  : (p as { value?: unknown }).value,
              }))
            );
          },
        },
        xAxis: {
          ...axisStyle(palette, "x"),
          type: "value",
          min: -inset,
          max: Math.max(n - 1, 1),
          interval: 1,
          axisLabel: {
            color: palette.chrome.inkSecondary,
            fontSize: 11,
            margin: 8,
            customValues: shownIdx,
            formatter: (v: number): string => labelOf(v),
          },
        },
        yAxis: {
          ...axisStyle(palette, "y"),
          type: "value",
          min: domain.lo,
          max: domain.hi,
          interval: domain.step,
          axisLabel: {
            color: palette.chrome.inkSecondary,
            fontSize: 11,
            margin: 6,
            align: "right",
            formatter: (v: number): string => compactEuro(v),
          },
        },
        series: [...series].reverse().map((s) => ({
          name: s.name,
          type: "line" as const,
          data: s.values.map((v, i) => [i, v]),
          showSymbol: true,
          symbol: "circle",
          symbolSize: (_value: unknown, params: { dataIndex: number }) =>
            params.dataIndex === lastIndex ? s.radius * 2 : 0,
          lineStyle: {
            width: s.width,
            color: s.color(palette),
            cap: "round" as const,
            join: "round" as const,
          },
          itemStyle: { color: s.color(palette) },
          emphasis: { disabled: true },
          z: s.key === "total" ? 3 : 2,
        })),
        graphic,
      };
      return option;
    },
    [monthEnds, series, lastIndex]
  );

  if (monthEnds.length === 0) {
    return (
      <Panel fill className="bk-span-7" title="Balance history">
        <p className="bk-flow-empty">No balance history yet.</p>
      </Panel>
    );
  }

  const span = bucketsRangeLabel(monthEnds);
  const noun = granularity ? GRANULARITY_NOUN[granularity] : "month";
  const showLegend =
    series.length > 1 &&
    bodySize !== null &&
    !hasEndLabels(series.length, bodySize.width, labelSlotWidth(series));
  const meta =
    selectedAccountId && series.length === 1
      ? `${series[0].name}, ${span}`
      : `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}, ${span}`;
  const summary = series
    .map(
      (s) =>
        `${s.name} ${formatCurrencyWhole(s.values[0])} to ${formatCurrencyWhole(s.values[lastIndex])}`
    )
    .join(", ");

  return (
    <Panel fill className="bk-span-7" title="Balance history" meta={meta}>
      <div ref={bodyRef} className="bk-bal-body">
        {showLegend ? (
          <ChartLegend
            items={series.map((s) => ({
              label: s.name,
              color: s.cssColor,
              value: formatCurrencyWhole(s.values[lastIndex]),
            }))}
          />
        ) : null}
        <ThemedChart
          buildOption={buildOption}
          ariaLabel={`Balance history per ${noun}, ${span}. ${summary}`}
        />
      </div>
    </Panel>
  );
}
