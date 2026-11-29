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
  tooltipStyle,
  type ChartPalette,
} from "@/lib/chart-theme";
import { resolveCollisions } from "@/lib/charts/label-collision";
import { balanceDomain, compactEuro } from "@/lib/charts/scales";
import { formatApproxEuro } from "@/lib/format";
import type { SandboxPoint } from "@/lib/stats/sandbox-projector";

import {
  differenceTone,
  formatSignedWhole,
  formatWholeEuro,
  monthLabelAt,
} from "./sandbox-format";

/** A one-time what-if drawn as an event hairline (spec 7.55). */
export interface SandboxChartEvent {
  /** Projection month the payment lands in (`targetYear * 12`). */
  readonly month: number;
  readonly name: string;
  /** Signed amount. */
  readonly amount: number;
}

interface ComparisonChartProps {
  /** 121 monthly points, month 0 to 120. */
  readonly points: readonly SandboxPoint[];
  /** Switched-on one-time what-ifs. */
  readonly events: readonly SandboxChartEvent[];
  /** The scenario has at least one what-if; otherwise only the baseline shows. */
  readonly hasRules: boolean;
}

const HORIZON = 120;
const LEFT = 44;
const BOTTOM = 24;
const LABEL_W = 124;
const NO_LABEL_RIGHT = 14;
const MIN_PLOT_FOR_LABELS = 240;
const ROW_GAP = 14;
/** Rough 11px DM Sans 500 glyph width, deliberately generous. */
const GLYPH_PX = 6;
/** Series order matters: the visual map targets the scenario line by index. */
const SCENARIO_SERIES_INDEX = 3;

function hasEndLabels(width: number): boolean {
  return width - LEFT - LABEL_W >= MIN_PLOT_FOR_LABELS;
}

function eventText(e: SandboxChartEvent): string {
  return `${e.name} ${formatSignedWhole(e.amount)}`;
}

/** Year labels shown: every year from 58px per year, every 2nd from 22px, else every 5th. */
function yearStride(slotPx: number): number {
  return slotPx >= 58 ? 1 : slotPx >= 22 ? 2 : 5;
}

function tooltipHtml(
  point: SandboxPoint,
  hasRules: boolean,
  events: readonly SandboxChartEvent[]
): string {
  const money = (n: number): string =>
    point.month === 0 ? formatWholeEuro(n) : `${formatApproxEuro(n)} €`;
  const row = (label: string, value: string, color?: string): string =>
    `<div style="display:flex;justify-content:space-between;gap:16px;font-variant-numeric:tabular-nums"><span style="color:var(--bk-text-secondary)">${label}</span><span${color ? ` style="color:${color}"` : ""}>${value}</span></div>`;
  const title = point.month === 0 ? "Today" : monthLabelAt(point.month);
  let html = `<div style="font-weight:600;margin-bottom:4px">${title}</div>`;
  if (hasRules) {
    const diff = point.scenario - point.baseline;
    const tone = differenceTone(diff);
    html += row("Scenario", money(point.scenario));
    html += row("Baseline", money(point.baseline));
    html += row(
      "Difference",
      formatSignedWhole(diff),
      tone === "positive"
        ? "var(--bk-positive)"
        : tone === "negative"
          ? "var(--bk-negative)"
          : undefined
    );
  } else {
    html += row("Baseline", money(point.baseline));
  }
  for (const e of events.filter((x) => x.month === point.month)) {
    html += `<div style="margin-top:4px;font-weight:500">${eventText(e)}</div>`;
  }
  return html;
}

/**
 * 10-year projection (spec 9.4, 8.6): scenario and baseline lines over 121
 * monthly points with the likely range (plus/minus one sigma times the square
 * root of the month), the balance-history y domain, event hairlines for
 * one-time what-ifs, collision-managed end labels (or a value legend on
 * narrow cards) and a crosshair tooltip with the signed difference.
 */
export function ComparisonChart({
  points,
  events,
  hasRules,
}: ComparisonChartProps): React.JSX.Element {
  const [bodyRef, bodySize] = useMeasuredSize<HTMLDivElement>();
  const end = points[points.length - 1];

  const buildOption = useCallback(
    (palette: ChartPalette, size: { width: number; height: number }) => {
      const endLabels = hasEndLabels(size.width);
      const right = endLabels ? LABEL_W : NO_LABEL_RIGHT;
      const plotW = size.width - LEFT - right;

      // Event labels stack upward when they would overlap (spec 7.55).
      const placed = events
        .map((e) => ({
          event: e,
          text: eventText(e),
          x: LEFT + (e.month / HORIZON) * plotW,
        }))
        .sort((a, b) => a.x - b.x)
        .map((item) => {
          const width = item.text.length * GLYPH_PX;
          const flip = item.x + 4 + width > LEFT + plotW;
          const from = flip ? item.x - 4 - width : item.x + 4;
          return { ...item, from, to: from + width, flip, row: 0 };
        });
      const rowEnds: number[] = [];
      for (const item of placed) {
        let row = rowEnds.findIndex((limit) => item.from >= limit + 6);
        if (row < 0) row = rowEnds.length;
        rowEnds[row] = item.to;
        item.row = row;
      }
      const top = placed.length > 0 ? 12 + rowEnds.length * ROW_GAP : 10;
      const plotH = size.height - top - BOTTOM;

      const values = points.flatMap((p) =>
        hasRules
          ? [p.baselineLower, p.baselineUpper, p.scenarioLower, p.scenarioUpper]
          : [p.baselineLower, p.baselineUpper]
      );
      const domain = balanceDomain(values);
      // Inset month 0 by 8px from the y axis, like the prototype.
      const inset = (8 * HORIZON) / Math.max(plotW - 8, 1);
      const px = (m: number): number =>
        LEFT + ((m + inset) / (HORIZON + inset)) * plotW;
      const py = (v: number): number =>
        top + ((domain.hi - v) / (domain.hi - domain.lo)) * plotH;

      const graphic: Record<string, unknown>[] = [];
      const text = (
        x: number,
        y: number,
        label: string,
        fill: string,
        align: "left" | "center" | "right",
        weight = 400
      ): void => {
        graphic.push({
          type: "text",
          silent: true,
          x,
          y,
          style: {
            text: label,
            fill,
            font: `${weight} 11px DM Sans, sans-serif`,
            textAlign: align,
            textVerticalAlign: "middle",
          },
        });
      };

      // X labels: "Now", then "Year N" at the stride the year slot allows.
      const slot = plotW / (10 + inset / 12);
      const stride = yearStride(slot);
      const labelY = size.height - 8;
      text(px(0), labelY, "Now", palette.chrome.inkSecondary, "left");
      for (let year = stride; year <= 10; year += stride) {
        const label = `Year ${year}`;
        const cx = px(year * 12);
        const half = (label.length * GLYPH_PX) / 2;
        if (cx + half > size.width) {
          text(size.width, labelY, label, palette.chrome.inkSecondary, "right");
        } else {
          text(cx, labelY, label, palette.chrome.inkSecondary, "center");
        }
      }

      for (const item of placed) {
        text(
          item.flip ? item.x - 4 : item.x + 4,
          top - 8 - item.row * ROW_GAP,
          item.text,
          palette.chrome.ink,
          item.flip ? "right" : "left",
          500
        );
      }

      if (endLabels) {
        const labels = [
          ...(hasRules ? [{ name: "Scenario", value: end.scenario }] : []),
          { name: "Baseline", value: end.baseline },
        ];
        const resolved = resolveCollisions(
          labels.map((l) => ({ target: py(l.value) })),
          ROW_GAP,
          { min: top, max: size.height - BOTTOM - 2 }
        );
        const dotX = px(HORIZON);
        labels.forEach((l, i) => {
          const p = resolved[i];
          if (p.leader) {
            graphic.push({
              type: "line",
              silent: true,
              shape: {
                x1: dotX + 4,
                y1: p.target,
                x2: dotX + 8,
                y2: p.position,
              },
              style: { stroke: palette.chrome.axis, lineWidth: 1 },
            });
          }
          text(
            dotX + 10,
            p.position,
            `${l.name} ${formatApproxEuro(l.value)} €`,
            palette.chrome.ink,
            "left",
            500
          );
        });
      }

      const belowZero = hasRules && points.some((p) => p.scenario < 0);
      const lineData = (pick: (p: SandboxPoint) => number): number[][] =>
        points.map((p) => [p.month, pick(p)]);
      const hidden = {
        showSymbol: false,
        silent: true,
        tooltip: { show: false },
        emphasis: { disabled: true },
      } as const;
      const bandColor = hasRules ? palette.net : palette.spend;
      const endDot =
        (radius: number) =>
        (_value: unknown, params: { dataIndex: number }): number =>
          params.dataIndex === HORIZON ? radius * 2 : 0;

      const option: EChartsOption = {
        ...baseOption(palette),
        grid: gridStyle({ left: LEFT, right, top, bottom: BOTTOM }),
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
            const month = Array.isArray(first?.value)
              ? Number(first.value[0])
              : -1;
            const point = points[month];
            return point ? tooltipHtml(point, hasRules, events) : "";
          },
        },
        xAxis: {
          ...axisStyle(palette, "x"),
          type: "value",
          min: -inset,
          max: HORIZON,
          interval: 12,
          axisLabel: { show: false },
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
        ...(belowZero
          ? {
              visualMap: {
                type: "piecewise",
                show: false,
                dimension: 1,
                seriesIndex: SCENARIO_SERIES_INDEX,
                pieces: [
                  { gt: 0, color: palette.net },
                  { lte: 0, color: palette.negative },
                ],
              },
            }
          : {}),
        series: [
          {
            ...hidden,
            name: "range-base",
            type: "line",
            stack: "range",
            lineStyle: { opacity: 0 },
            data: lineData((p) =>
              hasRules ? p.scenarioLower : p.baselineLower
            ),
          },
          {
            ...hidden,
            name: "range",
            type: "line",
            stack: "range",
            lineStyle: { opacity: 0 },
            areaStyle: { color: bandColor, opacity: 0.12 },
            data: lineData((p) =>
              hasRules
                ? p.scenarioUpper - p.scenarioLower
                : p.baselineUpper - p.baselineLower
            ),
          },
          {
            name: "Baseline",
            type: "line",
            data: lineData((p) => p.baseline),
            showSymbol: true,
            symbol: "circle",
            symbolSize: endDot(3),
            lineStyle: {
              width: 2,
              color: palette.spend,
              cap: "round",
              join: "round",
            },
            itemStyle: { color: palette.spend },
            emphasis: { disabled: true },
            z: 2,
            markLine:
              events.length > 0
                ? {
                    silent: true,
                    symbol: "none",
                    animation: false,
                    label: { show: false },
                    lineStyle: {
                      color: palette.chrome.axis,
                      width: 1,
                      type: "solid",
                    },
                    data: events.map((e) => ({ xAxis: e.month })),
                  }
                : undefined,
          },
          {
            name: "Scenario",
            type: "line",
            data: hasRules ? lineData((p) => p.scenario) : [],
            showSymbol: true,
            symbol: "circle",
            symbolSize: endDot(4),
            lineStyle: {
              width: 2.5,
              color: palette.net,
              cap: "round",
              join: "round",
            },
            itemStyle: { color: palette.net },
            emphasis: { disabled: true },
            z: 3,
          },
        ],
        graphic,
      };
      return option;
    },
    [points, events, hasRules, end]
  );

  const showValueLegend = bodySize !== null && !hasEndLabels(bodySize.width);
  const legendItems = useMemo(
    () => [
      {
        label: "Scenario",
        color: "var(--bk-net)",
        value: showValueLegend
          ? `${formatApproxEuro(end.scenario)} €`
          : undefined,
      },
      {
        label: "Baseline",
        color: "var(--bk-spend)",
        value: showValueLegend
          ? `${formatApproxEuro(end.baseline)} €`
          : undefined,
      },
      {
        label: "Likely range",
        color: "color-mix(in srgb, var(--bk-net) 30%, transparent)",
      },
    ],
    [showValueLegend, end]
  );

  const eventSummary =
    events.length > 0
      ? ` Events: ${events
          .map((e) => `${eventText(e)} in ${monthLabelAt(e.month)}`)
          .join(", ")}.`
      : "";
  const ariaLabel = hasRules
    ? `Projected balance over 10 years. Scenario reaches ${formatApproxEuro(end.scenario)} euros, baseline reaches ${formatApproxEuro(end.baseline)} euros.${eventSummary}`
    : `Projected balance over 10 years, from ${formatWholeEuro(points[0].baseline)} today to ${formatApproxEuro(end.baseline)} euros.`;

  return (
    <Panel
      fill
      className="bk-sbx-chart"
      title="10-year projection"
      meta={`${monthLabelAt(0)} to ${monthLabelAt(HORIZON)}`}
      description={
        hasRules
          ? "Shaded: likely range of the scenario, from how much your monthly net varies"
          : "Shaded: likely range, from how much your monthly net varies"
      }
    >
      <div ref={bodyRef} className="bk-sbx-chart-body">
        {hasRules ? <ChartLegend items={legendItems} /> : null}
        <ThemedChart buildOption={buildOption} ariaLabel={ariaLabel} />
      </div>
    </Panel>
  );
}
