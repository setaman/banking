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
  monthEnd,
  monthShortName,
  monthStart,
} from "@/lib/stats/complete-months";
import type { SparkMonth } from "@/lib/stats/dashboard";

export interface IncomeExpensesCardProps {
  /** Six months ending with the selected period (sparkMonths). */
  readonly months: readonly SparkMonth[];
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

const MINUS = "−";

/** Transactions URL for one month (`YYYY-MM`). */
export function monthTransactionsHref(month: string): string {
  return `/transactions?dateFrom=${monthStart(month)}&dateTo=${monthEnd(month)}`;
}

/**
 * Income vs expenses (spec 8.6): paired bars per month plus a solid net line.
 * Clicking a month opens that month's transactions.
 */
export function IncomeExpensesCard({
  months,
}: IncomeExpensesCardProps): React.JSX.Element {
  const router = useRouter();

  const onEvents = useMemo(
    () => ({
      click: (params: unknown): void => {
        const index = (params as { dataIndex?: number } | null)?.dataIndex;
        if (index == null) return;
        const month = months[index]?.month;
        if (month) router.push(monthTransactionsHref(month));
      },
    }),
    [months, router]
  );

  const buildOption = useCallback(
    (palette: ChartPalette, size: { width: number; height: number }) => {
      const count = months.length;
      const income = months.map((m) => m.income);
      const spend = months.map((m) => m.expenses);
      const net = months.map((m) => m.net);
      const domain = zeroDomain(
        Math.max(0, ...income, ...spend),
        0,
        Math.min(0, ...net),
        5
      );
      const slot = (size.width - LEFT - RIGHT) / Math.max(count, 1);
      const barW = Math.max(BAR_MIN, Math.min(BAR_MAX, slot * 0.3));
      const labels = months.map((m) => monthShortName(m.month));

      const option: EChartsOption = {
        ...baseOption(palette),
        grid: gridStyle({ left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM }),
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
            const m = months[i];
            if (!m) return "";
            const sign = m.net >= 0 ? "+" : MINUS;
            const row = (name: string, value: string): string =>
              `<div style="display:flex;justify-content:space-between;gap:16px;font-variant-numeric:tabular-nums"><span>${name}</span><span>${value}</span></div>`;
            return (
              `<div style="margin-bottom:4px">${monthShortName(m.month)} ${m.month.slice(0, 4)}</div>` +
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
              interval: 0,
            },
          },
          // Hidden twin axis: the transparent hit-area bars lay out here so
          // each one fills its whole month slot.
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
          // month's column opens that month (positive and negative halves).
          ...(["hitUp", "hitDown"] as const).map((name) => ({
            name,
            type: "bar" as const,
            xAxisIndex: 1,
            stack: "hit",
            data: months.map(() => (name === "hitUp" ? domain.hi : domain.lo)),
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
            data: income,
            barWidth: barW,
            barGap: `${(BAR_GAP / barW) * 100}%`,
            itemStyle: {
              color: palette.income,
              borderRadius: [3, 3, 0, 0],
            },
            emphasis: { disabled: true },
          },
          {
            name: "Expenses",
            type: "bar",
            data: spend,
            barWidth: barW,
            itemStyle: {
              color: palette.spend,
              borderRadius: [3, 3, 0, 0],
            },
            emphasis: { disabled: true },
          },
          {
            name: "Net",
            type: "line",
            data: net,
            smooth: false,
            symbol: "circle",
            symbolSize: 8,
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
    [months]
  );

  const span =
    months.length > 0
      ? `${monthShortName(months[0].month)} to ${monthShortName(months[months.length - 1].month)} ${months[months.length - 1].month.slice(0, 4)}`
      : "";

  return (
    <Panel
      fill
      className="bk-span-5"
      title="Income vs expenses"
      description="Click a month to view transactions"
    >
      {months.length === 0 ? (
        <p className="bk-flow-empty">No transactions to chart yet.</p>
      ) : (
        <div className="bk-ive-body">
          <ChartLegend items={LEGEND} />
          <ThemedChart
            buildOption={buildOption}
            onEvents={onEvents}
            ariaLabel={`Income and expenses per month, ${span}, with net cash flow line. Click a month to view its transactions.`}
          />
        </div>
      )}
    </Panel>
  );
}
