/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { Calendar } from "lucide-react";

import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

import {
  MotionCard,
  getTooltipColors,
  useChartTheme,
} from "@/components/insights/shared";

export interface WeekendVsWeekdayData {
  weekdayAvg: number;
  weekendAvg: number;
  weekdayTotal: number;
  weekendTotal: number;
  weekdayDays: number;
  weekendDays: number;
}

interface WeekendSpendingCardProps {
  weekendVsWeekday: WeekendVsWeekdayData;
}

/** Average daily spending on weekdays vs weekends. */
export function WeekendSpendingCard({
  weekendVsWeekday,
}: WeekendSpendingCardProps) {
  const { isDark, textColor, gridColor } = useChartTheme();

  // Weekend vs Weekday Chart
  const weekendChartOption = useMemo((): EChartsOption => {
    const tooltipColors = getTooltipColors(isDark);
    return {
      animation: true,
      backgroundColor: "transparent",
      grid: {
        left: "5%",
        right: "5%",
        bottom: "10%",
        top: "5%",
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
          return `<div style="padding: 4px 0;">
            <div style="font-weight: 600; margin-bottom: 6px;">${data.name}</div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: rgba(139, 92, 246, 1);"></span>
              <span style="flex: 1;">Avg/Day:</span>
              <span style="font-weight: 600;">${formatCurrency(data.value)}</span>
            </div>
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: ["Weekday", "Weekend"],
        axisLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: textColor, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => `€${value.toFixed(0)}`,
        },
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
      },
      series: [
        {
          type: "bar",
          data: [weekendVsWeekday.weekdayAvg, weekendVsWeekday.weekendAvg],
          itemStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(139, 92, 246, 1)" },
                { offset: 1, color: "rgba(217, 70, 239, 1)" },
              ],
            },
            borderRadius: [8, 8, 0, 0],
          },
          barWidth: "60%",
          emphasis: {
            itemStyle: {
              color: "inherit",
            },
          },
          label: {
            show: true,
            position: "top",
            color: textColor,
            formatter: (params: any) => formatCurrency(params.value),
          },
        },
      ],
    };
  }, [weekendVsWeekday, isDark, textColor, gridColor]);

  return (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="border-primary/10 relative overflow-hidden"
    >
      <div className="from-primary/5 to-chart-2/5 absolute inset-0 bg-gradient-to-br via-transparent opacity-50" />
      <CardHeader className="relative z-10 flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="text-primary h-5 w-5" />
            Weekend vs Weekday
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Average daily spending comparison
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="h-[250px]">
          <ReactECharts
            option={weekendChartOption}
            style={{ height: "100%", width: "100%" }}
            notMerge={true}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div className="text-center">
            <p className="text-muted-foreground">Weekday Total</p>
            <p className="text-foreground font-semibold">
              {formatCurrency(weekendVsWeekday.weekdayTotal)}
            </p>
            <p className="text-muted-foreground text-xs">
              {weekendVsWeekday.weekdayDays} days
            </p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground">Weekend Total</p>
            <p className="text-foreground font-semibold">
              {formatCurrency(weekendVsWeekday.weekendTotal)}
            </p>
            <p className="text-muted-foreground text-xs">
              {weekendVsWeekday.weekendDays} days
            </p>
          </div>
        </div>
      </CardContent>
    </MotionCard>
  );
}
