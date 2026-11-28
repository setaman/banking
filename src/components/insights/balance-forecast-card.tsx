/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { Target } from "lucide-react";

import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { BalancePredictionResult } from "@/lib/stats/calculations";
import { formatCurrency } from "@/lib/format";

import { MotionCard, useChartTheme } from "@/components/insights/shared";

interface BalanceForecastCardProps {
  balancePrediction: BalancePredictionResult;
  /** Current total balance, used as the "Now" anchor of the projection. */
  balance: number;
}

/** Flagship forward-looking balance projection (or its unavailable state). */
export function BalanceForecastCard({
  balancePrediction,
  balance,
}: BalanceForecastCardProps) {
  const { isDark, textColor, gridColor } = useChartTheme();

  // Balance Forecast Chart — self-contained, never shares state with other charts
  const forecastChartOption = useMemo((): EChartsOption | null => {
    if (!balancePrediction.available) return null;

    const { points } = balancePrediction.prediction;
    const projLineColor = isDark
      ? "rgba(139, 92, 246, 0.9)"
      : "rgba(124, 58, 237, 0.9)";
    const bandTopAlpha = isDark ? 0.12 : 0.08;
    const bandBotAlpha = isDark ? 0.03 : 0.02;

    // x-axis labels: "Now" + one label per projected year (e.g. "2027", "2028", …)
    const xLabels = ["Now", ...points.map((p) => p.label)];

    // Projected line: anchor at current balance (index 0) then N yearly points
    const projectedValues = [balance, ...points.map((p) => p.projected)];

    // Confidence band lower series (transparent base, stacked)
    const bandBaseValues = [balance, ...points.map((p) => p.lowerBound)];

    // Confidence band fill series: height = upper - lower (stacked on base)
    const bandFillValues = [
      0,
      ...points.map((p) => p.upperBound - p.lowerBound),
    ];

    return {
      animation: true,
      backgroundColor: "transparent",
      grid: {
        left: "5%",
        right: "4%",
        bottom: "10%",
        top: "15%",
        containLabel: true,
      },
      legend: {
        show: true,
        top: 0,
        right: 0,
        textStyle: { color: textColor, fontSize: 12 },
        // Only show the projected balance series; exclude underscore-named helpers
        data: [
          {
            name: "Projected Balance",
            icon: "path://M0,5 L4,5 M8,5 L12,5 M16,5 L20,5",
            itemStyle: { color: projLineColor },
            lineStyle: { color: projLineColor, type: "dashed", width: 2 },
          },
        ],
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark
          ? "rgba(30, 41, 59, 0.95)"
          : "rgba(255, 255, 255, 0.95)",
        borderColor: isDark
          ? "rgba(255, 255, 255, 0.15)"
          : "rgba(0, 0, 0, 0.1)",
        borderWidth: 1,
        textStyle: {
          color: isDark ? "rgba(241, 245, 249, 1)" : "rgba(30, 41, 59, 1)",
          fontSize: 12,
        },
        padding: [8, 12],
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return "";
          const idx = params[0].dataIndex as number;
          const label = xLabels[idx];

          // Index 0 is "Now" (current balance anchor) — show actual balance
          if (idx === 0) {
            return `<div style="padding: 4px 0;">
              <div style="font-weight: 600; margin-bottom: 6px;">Now</div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="display: inline-block; width: 10px; height: 2px; border-top: 2px dashed ${projLineColor}; flex-shrink: 0;"></span>
                <span style="flex: 1;">Current Balance:</span>
                <span style="font-weight: 600;">${formatCurrency(balance)}</span>
              </div>
            </div>`;
          }

          const pt = points[idx - 1];
          return `<div style="padding: 4px 0;">
            <div style="font-weight: 600; margin-bottom: 6px;">${label}</div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="display: inline-block; width: 10px; height: 2px; border-top: 2px dashed ${projLineColor}; flex-shrink: 0;"></span>
              <span style="flex: 1;">Projected:</span>
              <span style="font-weight: 600;">~${formatCurrency(pt.projected)}</span>
            </div>
            <div style="margin-top: 4px; font-size: 11px; color: ${isDark ? "rgba(148, 163, 184, 0.8)" : "rgba(100, 116, 139, 0.8)"};">
              Range: ${formatCurrency(pt.lowerBound)} — ${formatCurrency(pt.upperBound)}
            </div>
            <div style="margin-top: 2px; font-size: 11px; font-style: italic; color: ${isDark ? "rgba(148, 163, 184, 0.6)" : "rgba(100, 116, 139, 0.6)"};">(estimated)</div>
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: xLabels,
        boundaryGap: false,
        axisLine: { lineStyle: { color: gridColor } },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          // With 11 labels (Now + 10 years) rotate slightly so they never overlap,
          // and show every label (interval: 0).
          interval: 0,
          rotate: 30,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisLabel: {
          color: textColor,
          fontSize: 11,
          formatter: (value: number) => {
            if (Math.abs(value) >= 1000) {
              return `€${(value / 1000).toFixed(1)}k`;
            }
            return `€${value.toFixed(0)}`;
          },
        },
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
      },
      series: [
        // Band base — transparent floor at lowerBound (stacked, no visible area)
        {
          name: "_bandBase",
          type: "line",
          smooth: true,
          showSymbol: false,
          stack: "forecastBand",
          lineStyle: { width: 0, color: "transparent" },
          areaStyle: { color: "transparent", opacity: 0 },
          itemStyle: { color: "transparent", opacity: 0 },
          legendHoverLink: false,
          silent: true,
          data: bandBaseValues,
        },
        // Band fill — stacked height of upper - lower, violet gradient
        {
          name: "_bandFill",
          type: "line",
          smooth: true,
          showSymbol: false,
          stack: "forecastBand",
          lineStyle: { width: 0, color: "transparent" },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `rgba(139, 92, 246, ${bandTopAlpha})` },
                { offset: 1, color: `rgba(139, 92, 246, ${bandBotAlpha})` },
              ],
            },
          },
          itemStyle: { color: "transparent", opacity: 0 },
          legendHoverLink: false,
          silent: true,
          data: bandFillValues,
        },
        // Projected balance dashed violet line
        {
          name: "Projected Balance",
          type: "line",
          smooth: true,
          showSymbol: false,
          z: 8,
          lineStyle: {
            width: 2.5,
            color: projLineColor,
            type: "dashed",
          },
          itemStyle: { color: projLineColor },
          emphasis: {
            focus: "series",
            lineStyle: { width: 3 },
          },
          data: projectedValues,
        },
      ],
    };
  }, [balancePrediction, balance, isDark, textColor, gridColor]);

  return balancePrediction.available ? (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="border-primary/10 relative overflow-hidden md:col-span-2"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-indigo-500/5 opacity-50" />

      <CardHeader className="relative z-10 flex flex-row items-start justify-between gap-4 pb-4">
        <div className="flex-1">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-violet-400" />
            Balance Projection
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            A rough estimate of where your total balance is heading, based on
            your recent monthly income vs spending. Not a guarantee.
          </p>
          <p className="text-muted-foreground/70 mt-1 text-xs">
            Based on your last {balancePrediction.prediction.monthsUsed} month
            {balancePrediction.prediction.monthsUsed === 1 ? "" : "s"} of
            history.
          </p>
        </div>
        {/* Summary stat — final projected year */}
        <div className="shrink-0 text-right">
          <p className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-2xl font-bold text-transparent">
            ~
            {formatCurrency(
              balancePrediction.prediction.points[
                balancePrediction.prediction.points.length - 1
              ].projected
            )}
          </p>
          <p className="text-muted-foreground/80 text-xs">
            expected by{" "}
            {
              balancePrediction.prediction.points[
                balancePrediction.prediction.points.length - 1
              ].label
            }
          </p>
          <p className="text-muted-foreground/70 mt-0.5 text-xs">
            between{" "}
            {formatCurrency(
              balancePrediction.prediction.points[
                balancePrediction.prediction.points.length - 1
              ].lowerBound
            )}{" "}
            and{" "}
            {formatCurrency(
              balancePrediction.prediction.points[
                balancePrediction.prediction.points.length - 1
              ].upperBound
            )}
          </p>
        </div>
      </CardHeader>

      <CardContent className="relative z-10">
        {/* Confidence notes */}
        {balancePrediction.prediction.confidence === "volatile" && (
          <p className="text-muted-foreground/70 mb-3 text-xs">
            Your monthly cash flow varies a lot, so treat this as a rough guide.
          </p>
        )}
        {balancePrediction.prediction.confidence === "low" && (
          <p className="text-muted-foreground/70 mb-3 text-xs">
            Based on limited history — this will sharpen over time.
          </p>
        )}

        {/* Self-contained forecast chart */}
        {forecastChartOption && (
          <div className="h-[280px]">
            <ReactECharts
              option={forecastChartOption}
              style={{ height: "100%", width: "100%" }}
              notMerge={true}
            />
          </div>
        )}
      </CardContent>
    </MotionCard>
  ) : (
    /* Unavailable state */
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="relative overflow-hidden border-violet-500/20"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-indigo-500/5 opacity-50" />
      <CardContent className="relative z-10 flex items-center justify-between gap-6 p-6">
        <div>
          <p className="text-3xl font-bold text-violet-400/60">—</p>
          <p className="text-muted-foreground mt-2 text-sm">
            Not enough history yet — we need at least 3 months to forecast your
            balance. Keep tracking and check back soon.
          </p>
        </div>
        <Target className="h-10 w-10 shrink-0 text-violet-400/30" />
      </CardContent>
    </MotionCard>
  );
}
