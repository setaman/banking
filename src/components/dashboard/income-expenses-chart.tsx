"use client";

import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { EChartsOption } from "echarts";

import { ChartLegend } from "@/components/charts/chart-legend";
import { ThemedChart } from "@/components/charts/themed-chart";
import { Panel } from "@/components/shared/panel";
import {
  axisStyle,
  baseOption,
  formatTooltipEuro,
  gridStyle,
  tooltipStyle,
  type ChartPalette,
} from "@/lib/chart-theme";
import { compactEuro, zeroDomain } from "@/lib/charts/scales";
import {
  GRANULARITY_NOUN,
  bucketAxisLabel,
  bucketTitle,
  bucketsRangeLabel,
  bucketsSpanYears,
  bucketLabelSlot,
  type ChartBucket,
  type ChartGranularity,
} from "@/lib/stats/chart-buckets";

export interface IncomeExpensesCardProps {
  /**
   * Buckets covering exactly the selected period (`chartBuckets`): one per
   * day, ISO week or month by the period's length. Partial or unfinished
   * buckets are drawn in the soft series colours.
   */
  readonly buckets: readonly ChartBucket[];
  readonly granularity: ChartGranularity | null;
}

const LEGEND = [
  { label: "Income", color: "var(--bk-income)" },
  { label: "Expenses", color: "var(--bk-spend)" },
  { label: "Net", color: "var(--bk-net)" },
] as const;

const LEFT = 34;
const RIGHT = 6;
const TOP = 10;
const BOTTOM = 24;
const BAR_GAP = 4;
const BAR_MAX = 20;
const BAR_MIN = 8;
/** Slots narrower than this let bars shrink below `BAR_MIN`. */
const DENSE_SLOT = 28;
const BAR_MIN_DENSE = 3;
/** A bar is never thinner than this. */
const BAR_FLOOR = 1.5;

const MINUS = "−";

/** Transactions URL for one bucket: exactly its days. */
export function bucketTransactionsHref(
  bucket: Pick<ChartBucket, "from" | "to">
): string {
  return `/transactions?dateFrom=${bucket.from}&dateTo=${bucket.to}`;
}

/**
 * Income vs expenses (spec 8.6): paired bars per bucket (day, week or month)
 * plus a solid net line. Clicking a bar opens that bucket's transactions.
 */
export function IncomeExpensesCard({
  buckets,
  granularity,
}: IncomeExpensesCardProps): React.JSX.Element {
  const router = useRouter();

  const onEvents = useMemo(
    () => ({
      click: (params: unknown): void => {
        const index = (params as { dataIndex?: number } | null)?.dataIndex;
        if (index == null) return;
        const bucket = buckets[index];
        if (bucket) router.push(bucketTransactionsHref(bucket));
      },
    }),
    [buckets, router]
  );

  const buildOption = useCallback(
    (palette: ChartPalette, size: { width: number; height: number }) => {
      const count = buckets.length;
      const income = buckets.map((m) => m.income);
      const spend = buckets.map((m) => m.expenses);
      const net = buckets.map((m) => m.net);
      const domain = zeroDomain(
        Math.max(0, ...income, ...spend),
        0,
        Math.min(0, ...net),
        5
      );
      const slot = (size.width - LEFT - RIGHT) / Math.max(count, 1);
      // The pair (two bars and the gap) stays inside 85 % of its slot, so
      // dense charts (up to 62 days) get thin bars instead of overlapping ones.
      const gap = slot >= 16 ? BAR_GAP : slot >= 8 ? 2 : 1;
      const wanted = Math.max(
        slot >= DENSE_SLOT ? BAR_MIN : BAR_MIN_DENSE,
        Math.min(BAR_MAX, slot * 0.3)
      );
      const barW = Math.max(
        BAR_FLOOR,
        Math.min(wanted, (slot * 0.85 - gap) / 2)
      );
      const radius = Math.min(3, barW / 2);
      const dotSize = slot >= 14 ? 8 : slot >= 8 ? 5 : 3;
      const multiYear = bucketsSpanYears(buckets);
      // Show every label when they fit, otherwise every n-th one, counted
      // back from the last bucket so the end of the period keeps its label.
      const step = Math.max(
        1,
        Math.ceil(
          bucketLabelSlot(buckets[0]?.granularity ?? "month") /
            Math.max(slot, 1)
        )
      );
      const labels = buckets.map((_, i) => bucketAxisLabel(buckets, i));
      const bottom = multiYear ? BOTTOM + 14 : BOTTOM;
      const soft = (full: string, light: string, partial: boolean) =>
        partial
          ? { color: light, borderColor: full, borderWidth: 1 }
          : { color: full };
      const isSoft = (m: ChartBucket): boolean => m.partial || m.incomplete;

      const option: EChartsOption = {
        ...baseOption(palette),
        grid: gridStyle({ left: LEFT, right: RIGHT, top: TOP, bottom }),
        tooltip: {
          ...tooltipStyle(palette),
          trigger: "axis",
          axisPointer: {
            type: "shadow",
            shadowStyle: { color: palette.panelAlt, opacity: 0.6 },
          },
          formatter: (params: unknown): string => {
            const list = (Array.isArray(params) ? params : [params]) as {
              dataIndex?: number;
            }[];
            const i = list[0]?.dataIndex ?? -1;
            const m = buckets[i];
            if (!m) return "";
            const sign = m.net >= 0 ? "+" : MINUS;
            const row = (name: string, value: string): string =>
              `<div style="display:flex;justify-content:space-between;gap:16px;font-variant-numeric:tabular-nums"><span>${name}</span><span>${value}</span></div>`;
            return (
              `<div style="margin-bottom:4px">${bucketTitle(m)}</div>` +
              row("Income", formatTooltipEuro(m.income)) +
              row("Expenses", formatTooltipEuro(m.expenses)) +
              row("Net", `${sign}${formatTooltipEuro(Math.abs(m.net))}`) +
              `<div style="margin-top:4px;color:${palette.chrome.inkSecondary}">Click to view transactions</div>`
            );
          },
        },
        xAxis: [
          {
            ...axisStyle(palette, "x"),
            type: "category",
            data: labels,
            axisLabel: {
              color: palette.chrome.inkSecondary,
              fontSize: 11,
              margin: 8,
              interval: (index: number): boolean =>
                (count - 1 - index) % step === 0,
              hideOverlap: true,
            },
          },
          // Hidden twin axis: the transparent hit-area bars lay out here so
          // each one fills its whole bucket slot.
          { type: "category", data: labels, show: false },
        ],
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
        series: [
          // Full-height, full-slot transparent bars: a click anywhere in a
          // bucket's column opens its transactions (positive and negative halves).
          ...(["hitUp", "hitDown"] as const).map((name) => ({
            name,
            type: "bar" as const,
            xAxisIndex: 1,
            stack: "hit",
            data: buckets.map(() => (name === "hitUp" ? domain.hi : domain.lo)),
            barWidth: Math.max(1, Math.floor(slot)),
            barCategoryGap: 0,
            itemStyle: { color: "transparent" },
            emphasis: { disabled: true },
            silent: false,
            tooltip: { show: false },
            z: 0,
          })),
          {
            name: "Income",
            type: "bar",
            data: buckets.map((m) => ({
              value: m.income,
              itemStyle: {
                ...soft(palette.income, palette.incomeSoft, isSoft(m)),
                borderRadius: [radius, radius, 0, 0],
              },
            })),
            barWidth: barW,
            barGap: `${(gap / barW) * 100}%`,
            itemStyle: {
              color: palette.income,
              borderRadius: [radius, radius, 0, 0],
            },
            emphasis: { disabled: true },
          },
          {
            name: "Expenses",
            type: "bar",
            data: buckets.map((m) => ({
              value: m.expenses,
              itemStyle: {
                ...soft(palette.spend, palette.spendSoft, isSoft(m)),
                borderRadius: [radius, radius, 0, 0],
              },
            })),
            barWidth: barW,
            itemStyle: {
              color: palette.spend,
              borderRadius: [radius, radius, 0, 0],
            },
            emphasis: { disabled: true },
          },
          {
            name: "Net",
            type: "line",
            data: net,
            smooth: false,
            symbol: "circle",
            symbolSize: dotSize,
            lineStyle: {
              width: 2,
              color: palette.net,
              cap: "round",
              join: "round",
            },
            itemStyle: { color: palette.net },
            emphasis: { disabled: true },
            z: 10,
          },
        ],
      };
      return option;
    },
    [buckets]
  );

  const span = bucketsRangeLabel(buckets);
  const noun = granularity ? GRANULARITY_NOUN[granularity] : "month";

  return (
    <Panel
      fill
      className="bk-span-5"
      title="Income vs expenses"
      description={
        span
          ? `${span}, per ${noun}. Click a bar to view transactions`
          : undefined
      }
    >
      {buckets.length === 0 ? (
        <p className="bk-flow-empty">No transactions to chart yet.</p>
      ) : (
        <div className="bk-ive-body">
          <ChartLegend items={LEGEND} />
          <ThemedChart
            buildOption={buildOption}
            onEvents={onEvents}
            ariaLabel={`Income and expenses per ${noun}, ${span}, with net cash flow line. Click a bar to view its transactions.`}
          />
        </div>
      )}
    </Panel>
  );
}
