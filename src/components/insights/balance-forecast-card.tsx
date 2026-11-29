"use client";

import { useCallback } from "react";
import type { EChartsOption } from "echarts";

import { ThemedChart } from "@/components/charts/themed-chart";
import { InsightCard } from "@/components/shared/insight-card";
import { KeyValueList } from "@/components/shared/key-value-list";
import { Panel } from "@/components/shared/panel";
import {
  axisStyle,
  baseOption,
  gridStyle,
  tooltipStyle,
  type ChartPalette,
} from "@/lib/chart-theme";
import { balanceDomain, compactEuro, niceStep } from "@/lib/charts/scales";
import { cn } from "@/lib/utils";
import { formatCurrencyWhole } from "@/lib/format";
import type { InsightGate, ProjectionInsight } from "@/lib/stats/insights";

const QUESTION = "Where is your balance heading?";
const BASIS = "A rough estimate, not a guarantee";
const LEFT = 40;
const RIGHT = 18;
const TOP = 10;
const BOTTOM = 24;
/** Smallest distance between two x labels, in px. */
const LABEL_GAP = 44;

interface BalanceForecastCardProps {
  /** `projection` from `getInsights()`; omit while loading. */
  gate?: InsightGate<ProjectionInsight>;
  loading?: boolean;
  className?: string;
}

/** Splits "160.987 €" style whole-euro text into number and unit. */
function splitApprox(text: string): { integer: string; unit: string } {
  const i = text.search(/[\s ]/);
  return i < 0
    ? { integer: text, unit: "" }
    : { integer: text.slice(0, i), unit: text.slice(i) };
}

const AMOUNT = /([+\u2212-]?\d[\d.]*(?:,\d+)?[\s\u00a0]\u20ac)/;

/** Wraps the euro amounts of a sentence in `<strong>` (key figures, spec 7.48). */
function emphasizeAmounts(sentence: string): React.ReactNode[] {
  return sentence
    .split(AMOUNT)
    .map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}

/** x label indices: every k-th year, the last year always, "Today" first. */
function visibleLabels(count: number, slot: number): Set<number> {
  const last = count - 1;
  const k = Math.max(1, Math.ceil(LABEL_GAP / Math.max(slot, 1)));
  const out = new Set<number>();
  for (let i = last; i > 0; i -= k) out.add(i);
  // "Today" only when it keeps its distance from the first year label.
  const firstShown = Math.min(...out);
  if (firstShown * slot >= LABEL_GAP) out.add(0);
  return out;
}

/**
 * "Where is your balance heading?" (spec 9.2 card 1, chart 8.6): the 10-year
 * projection as a dashed line with its likely range, summary column left.
 */
export function BalanceForecastCard({
  gate,
  loading = false,
  className,
}: BalanceForecastCardProps): React.JSX.Element {
  const data = gate?.status === "ready" ? gate.data : null;

  const buildOption = useCallback(
    (palette: ChartPalette, size: { width: number; height: number }) => {
      if (!data) return {} as EChartsOption;
      const pts = data.points;
      const labels = ["Today", ...pts.map((p) => p.label)];
      const projected = [data.balance, ...pts.map((p) => p.projected)];
      const lower = [data.balance, ...pts.map((p) => p.lower)];
      const upper = [data.balance, ...pts.map((p) => p.upper)];

      // Balance rule (8.6): zero is shown when the balance is within a step of it.
      const base = balanceDomain([...lower, ...upper]);
      const maxV = Math.max(...upper);
      const step =
        base.lo === 0 ? niceStep(maxV, size.height >= 260 ? 7 : 4) : base.step;
      const lo = base.lo;
      const hi = Math.max(Math.ceil(maxV / step) * step, lo + step);

      const plotW = size.width - LEFT - RIGHT;
      const slot = plotW / (labels.length - 1);
      const shown = visibleLabels(labels.length, slot);
      const accent = palette.net;

      const option: EChartsOption = {
        ...baseOption(palette),
        grid: gridStyle({ left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM }),
        tooltip: {
          ...tooltipStyle(palette),
          trigger: "axis",
          axisPointer: {
            type: "shadow",
            shadowStyle: { color: palette.panelAlt, opacity: 0.5 },
          },
          formatter: (params: unknown): string => {
            const list = (Array.isArray(params) ? params : [params]) as {
              dataIndex?: number;
            }[];
            const i = list[0]?.dataIndex ?? 0;
            return i === 0
              ? `Today: ${formatCurrencyWhole(data.balance)}`
              : pts[i - 1].tooltip;
          },
        },
        xAxis: {
          ...axisStyle(palette, "x"),
          type: "category",
          data: labels,
          boundaryGap: false,
          axisLabel: {
            color: palette.chrome.inkSecondary,
            fontSize: 11,
            margin: 8,
            interval: (index: number): boolean => shown.has(index),
          },
        },
        yAxis: {
          ...axisStyle(palette, "y"),
          type: "value",
          min: lo,
          max: hi,
          interval: step,
          axisLabel: {
            color: palette.chrome.inkSecondary,
            fontSize: 11,
            margin: 6,
            align: "right",
            formatter: (v: number): string => compactEuro(v),
          },
        },
        series: [
          {
            name: "band-base",
            type: "line",
            data: lower,
            stack: "range",
            symbol: "none",
            lineStyle: { opacity: 0 },
            silent: true,
            tooltip: { show: false },
          },
          {
            name: "Likely range",
            type: "line",
            data: upper.map((u, i) => u - lower[i]),
            stack: "range",
            symbol: "none",
            lineStyle: { opacity: 0 },
            areaStyle: { color: accent, opacity: 0.14 },
            silent: true,
          },
          {
            name: "Projected balance",
            type: "line",
            data: projected.map((value, i) => {
              if (i === 0) {
                return {
                  value,
                  symbol: "circle",
                  symbolSize: 8,
                  itemStyle: {
                    color: palette.chrome.surface,
                    borderColor: accent,
                    borderWidth: 2,
                  },
                };
              }
              if (i === projected.length - 1) {
                return {
                  value,
                  symbol: "circle",
                  symbolSize: 8,
                  itemStyle: { color: accent },
                };
              }
              return { value, symbol: "none" };
            }),
            smooth: false,
            lineStyle: {
              width: 2,
              color: accent,
              type: [6, 4],
              cap: "round",
              join: "round",
            },
            itemStyle: { color: accent },
            emphasis: { disabled: true },
            z: 10,
          },
        ],
      };
      return option;
    },
    [data]
  );

  if (loading || !gate) {
    return (
      <InsightCard
        id="insight-projection"
        question={QUESTION}
        basis={BASIS}
        loading
        fill
        className={cn("bk-ins-proj", className)}
      />
    );
  }

  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="insight-projection"
        question={QUESTION}
        basis={BASIS}
        insufficient={gate}
        className={cn("bk-ins-proj", className)}
      />
    );
  }

  const d = gate.data;
  const end = splitApprox(d.endText);
  const last = d.points[d.points.length - 1];
  const aria = `Projected total balance from today, ${formatCurrencyWhole(d.balance)}, to about ${formatCurrencyWhole(d.endValue)} in ${last.monthLabel}, likely range ${formatCurrencyWhole(d.rangeLow)} to ${formatCurrencyWhole(d.rangeHigh)}`;

  return (
    <Panel
      id="insight-projection"
      aria-labelledby="insight-projection-q"
      fill
      className={cn("bk-ins bk-ins-proj", className)}
    >
      <div className="bk-ins-head">
        <h2 id="insight-projection-q" className="bk-ins-q">
          {QUESTION}
        </h2>
        <span className="bk-ins-basis">{BASIS}</span>
      </div>
      <div className="bk-ins-proj-body">
        <div className="bk-ins-proj-summary">
          <div className="bk-ins-answer">
            <span className="bk-ins-value bk-ins-value--net">
              {end.integer}
              <span className="bk-frac">{end.unit}</span>
            </span>
            <span className="bk-ins-value-label">{d.endLabel}</span>
          </div>
          <p className="bk-ins-sentence">{emphasizeAmounts(d.sentence)}</p>
          <KeyValueList
            facts
            className="bk-ins-milestones"
            items={d.milestones.map((m) => ({
              id: String(m.year),
              label: m.label,
              value: m.text,
            }))}
          />
          {d.caveat ? (
            <p className="bk-ins-note bk-ins-proj-caveat">{d.caveat}</p>
          ) : null}
        </div>
        <div className="bk-ins-proj-chart">
          <ul className="bk-legend">
            <li className="bk-legend-item">
              <span
                className="bk-legend-swatch bk-legend-swatch--dash"
                aria-hidden="true"
              />
              <span>Projected balance</span>
            </li>
            <li className="bk-legend-item">
              <span
                className="bk-legend-swatch bk-legend-swatch--band"
                aria-hidden="true"
              />
              <span>Likely range</span>
            </li>
          </ul>
          <ThemedChart buildOption={buildOption} ariaLabel={aria} />
        </div>
      </div>
    </Panel>
  );
}
