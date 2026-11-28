/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { format, parseISO } from "date-fns";
import { Activity } from "lucide-react";

import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

import {
  MotionCard,
  getTooltipColors,
  useChartTheme,
} from "@/components/insights/shared";

export interface DailySpendingPoint {
  date: string;
  expenses: number;
  income: number;
  net: number;
}

interface FinancialPulseCardProps {
  /** Per-day totals sorted ascending by date; the card shows the last 30. */
  dailySpending: DailySpendingPoint[];
}

/** Last-30-days spending sparkline with income markers. */
export function FinancialPulseCard({ dailySpending }: FinancialPulseCardProps) {
  const { isDark } = useChartTheme();

  // Financial Pulse Chart (Sparkline with income markers)
  const pulseChartOption = useMemo((): EChartsOption => {
    const tooltipColors = getTooltipColors(isDark);
    const last30Days = dailySpending.slice(-30);

    return {
      animation: true,
      backgroundColor: "transparent",
      grid: {
        left: "5%",
        right: "5%",
        bottom: "10%",
        top: "10%",
        containLabel: true,
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: tooltipColors.backgroundColor,
        borderColor: tooltipColors.borderColor,
        borderWidth: 1,
        textStyle: {
          color: tooltipColors.textColor,
          fontSize: 12,
        },
        padding: [8, 12],
        formatter: (params: any) => {
          const data = params[0];
          const dayData = last30Days[data.dataIndex];
          const dateStr = format(parseISO(dayData.date), "MMM dd");
          return `<div style="padding: 4px 0;">
            <div style="font-weight: 600; margin-bottom: 6px;">${dateStr}</div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: rgba(244, 114, 182, 1);"></span>
              <span style="flex: 1;">Expenses:</span>
              <span style="font-weight: 600;">${formatCurrency(dayData.expenses)}</span>
            </div>
            ${
              dayData.income > 0
                ? `
            <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: rgba(20, 184, 166, 1);"></span>
              <span style="flex: 1;">Income:</span>
              <span style="font-weight: 600;">${formatCurrency(dayData.income)}</span>
            </div>`
                : ""
            }
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: last30Days.map((d) => format(parseISO(d.date), "MMM dd")),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
      },
      yAxis: {
        type: "value",
        show: false,
      },
      series: [
        {
          type: "line",
          data: last30Days.map((d) => d.expenses),
          smooth: true,
          showSymbol: false,
          lineStyle: {
            width: 2,
            color: "rgba(244, 114, 182, 1)", // pink-400 equivalent
          },
          emphasis: {
            itemStyle: {
              color: "inherit",
            },
            lineStyle: {
              color: "inherit",
            },
            areaStyle: {
              color: "inherit",
            },
          },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(244, 114, 182, 0.3)" },
                { offset: 1, color: "rgba(244, 114, 182, 0.05)" },
              ],
            },
          },
        },
        {
          type: "scatter",
          data: last30Days
            .map((d, idx) => (d.income > 0 ? [idx, d.expenses] : null))
            .filter((d) => d !== null),
          symbolSize: 8,
          emphasis: {
            itemStyle: {
              color: "inherit",
            },
          },
          itemStyle: {
            color: "rgba(20, 184, 166, 1)",
            shadowBlur: 5,
            shadowColor: "rgba(20, 184, 166, 0.5)",
          },
        },
      ],
    };
  }, [dailySpending, isDark]);

  return (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="border-primary/10 relative overflow-hidden md:col-span-2"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 via-transparent to-purple-500/5 opacity-50" />
      <CardHeader className="relative z-10 flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-pink-400" />
            Financial Pulse
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Last 30 days spending rhythm (green dots = income)
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="h-[200px]">
          <ReactECharts
            option={pulseChartOption}
            style={{ height: "100%", width: "100%" }}
            notMerge={true}
          />
        </div>
      </CardContent>
    </MotionCard>
  );
}
