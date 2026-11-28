/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { format, parseISO } from "date-fns";
import { TrendingUp } from "lucide-react";

import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { UnifiedTransaction } from "@/lib/banking/types";
import type { ExpenseVolatility } from "@/lib/stats/calculations";
import { formatCurrency } from "@/lib/format";

import {
  MotionCard,
  getTooltipColors,
  useChartTheme,
} from "@/components/insights/shared";

interface ExpenseVolatilityCardProps {
  transactions: UnifiedTransaction[];
  expenseVolatility: ExpenseVolatility;
}

/** Monthly spending variation: line chart plus mean / coefficient stats. */
export function ExpenseVolatilityCard({
  transactions,
  expenseVolatility,
}: ExpenseVolatilityCardProps) {
  const { isDark, textColor, gridColor } = useChartTheme();

  // Expense Volatility Chart (Line chart showing monthly expenses)
  const volatilityChartOption = useMemo((): EChartsOption => {
    const tooltipColors = getTooltipColors(isDark);
    const monthlyExpenses = new Map<string, number>();
    transactions
      .filter((tx) => tx.amount < 0)
      .forEach((tx) => {
        const month = tx.bookingDate.substring(0, 7);
        monthlyExpenses.set(
          month,
          (monthlyExpenses.get(month) || 0) + Math.abs(tx.amount)
        );
      });

    const sortedMonths = Array.from(monthlyExpenses.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );

    return {
      animation: true,
      backgroundColor: "transparent",
      grid: {
        left: "5%",
        right: "5%",
        bottom: "5%",
        top: "5%",
        containLabel: true,
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: tooltipColors.backgroundColor,
        borderColor: tooltipColors.borderColor,
        textStyle: {
          color: tooltipColors.textColor,
          fontSize: 12,
        },
        padding: [8, 12],
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return "";
          const param = params[0];
          return `
            <div style="padding: 4px 0;">
              <div style="font-weight: 600; margin-bottom: 6px;">${param.name}</div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: rgba(251, 146, 60, 1);"></span>
                <span style="flex: 1;">Total Expenses:</span>
                <span style="font-weight: 600;">${formatCurrency(param.value)}</span>
              </div>
            </div>
          `;
        },
      },
      xAxis: {
        type: "category",
        data: sortedMonths.map(([month]) =>
          format(parseISO(month + "-01"), "MMM yy")
        ),
        axisLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => `€${(value / 1000).toFixed(1)}k`,
        },
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
      },
      series: [
        {
          type: "line",
          data: sortedMonths.map(([, amount]) => amount),
          smooth: true,
          lineStyle: {
            width: 3,
            color: "rgba(251, 146, 60, 1)", // orange-400 equivalent
          },
          itemStyle: {
            color: "rgba(251, 146, 60, 1)",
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
                { offset: 0, color: "rgba(251, 146, 60, 0.3)" },
                { offset: 1, color: "rgba(251, 146, 60, 0.05)" },
              ],
            },
          },
        },
      ],
    };
  }, [transactions, isDark, textColor, gridColor]);

  return (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="border-primary/10 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-amber-500/5 opacity-50" />
      <CardHeader className="relative z-10 flex flex-row items-center justify-between pb-4">
        <div className="flex-1">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-400" />
            Expense Volatility
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Monthly spending variation
          </p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-xs">Std Dev</p>
          <p className="text-foreground text-lg font-bold">
            {expenseVolatility.formatted}
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="h-[250px]">
          <ReactECharts
            option={volatilityChartOption}
            style={{ height: "100%", width: "100%" }}
            notMerge={true}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div className="text-center">
            <p className="text-muted-foreground">Mean</p>
            <p className="text-foreground font-semibold">
              {formatCurrency(expenseVolatility.mean)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground">Coefficient</p>
            <p className="text-foreground font-semibold">
              {(expenseVolatility.coefficient * 100).toFixed(1)}%
            </p>
          </div>
        </div>
      </CardContent>
    </MotionCard>
  );
}
