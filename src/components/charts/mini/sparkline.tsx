"use client";

import { monthShortName } from "@/lib/stats/complete-months";
import type { SparkMonth } from "@/lib/stats/dashboard";
import { formatCurrency } from "@/lib/format";

import { useChartTooltip } from "../chart-tooltip";
import { MiniSvg, type MiniTone } from "./mini-svg";

/** Which `SparkMonth` series a stat sparkline plots. */
export type SparklineSeries = "income" | "expenses" | "net";

const TONE: Record<SparklineSeries, MiniTone> = {
  income: "income",
  expenses: "spend",
  net: "net",
};

const SERIES_NAME: Record<SparklineSeries, string> = {
  income: "Income",
  expenses: "Expenses",
  net: "Net cash flow",
};

interface SparklineProps {
  /** `DashboardStats.sparkMonths`. */
  readonly months: readonly Pick<SparkMonth, "month" | SparklineSeries>[];
  readonly series: SparklineSeries;
}

/**
 * Stat-tile sparkline (spec 8.6): fills a 64px slot, domain min..max with 10 %
 * padding (no axis, so no baseline is implied), 12 % area, 1.5px line, 3px end
 * dot, no labels. Draws left to right in 500ms.
 */
export function Sparkline({
  months,
  series,
}: SparklineProps): React.JSX.Element {
  const values = months.map((m) => m[series]);
  const tone = TONE[series];
  const first = months[0];
  const last = months[months.length - 1];
  const label =
    first && last
      ? `${SERIES_NAME[series]}, ${monthShortName(first.month)} to ${monthShortName(last.month)}`
      : SERIES_NAME[series];
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MiniSvg variant="slot" ariaLabel={label}>
        {({ width: w, height: h }) => {
          if (values.length === 0) return null;
          const lo0 = Math.min(...values);
          const hi0 = Math.max(...values);
          const pad = (hi0 - lo0) * 0.1 || 1;
          const lo = lo0 - pad;
          const hi = hi0 + pad;
          const n = values.length;
          const x = (i: number): number =>
            n === 1 ? w / 2 : 4 + (i * (w - 8)) / (n - 1);
          const y = (v: number): number => h - ((v - lo) / (hi - lo)) * h;
          const line = values
            .map(
              (v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`
            )
            .join(" ");
          const lastV = values[n - 1];
          // Each month's slot reaches halfway to its neighbours.
          const edge = (i: number): number =>
            i <= 0 ? 0 : i >= n ? w : (x(i - 1) + x(i)) / 2;
          const active = months.findIndex((m) => m.month === activeKey);
          return (
            <>
              {active >= 0 ? (
                <rect
                  x={edge(active)}
                  y={0}
                  width={edge(active + 1) - edge(active)}
                  height={h}
                  className="bk-chart-band"
                />
              ) : null}
              <g className="bk-mini-draw">
                <path
                  d={`${line} L${x(n - 1).toFixed(1)},${h} L${x(0).toFixed(1)},${h} Z`}
                  className={`bk-spark-area bk-spark-area--${tone}`}
                />
                <path
                  d={line}
                  className={`bk-spark-line bk-spark-line--${tone}`}
                />
                <circle
                  cx={x(n - 1)}
                  cy={y(lastV)}
                  r={3}
                  className={`bk-spark-dot bk-spark-dot--${tone}`}
                />
                {active >= 0 ? (
                  <circle
                    cx={x(active)}
                    cy={y(values[active])}
                    r={3}
                    className={`bk-spark-dot bk-spark-dot--${tone}`}
                  />
                ) : null}
              </g>
              {months.map((m, i) => (
                <rect
                  key={m.month}
                  x={edge(i)}
                  y={0}
                  width={edge(i + 1) - edge(i)}
                  height={h}
                  className="bk-chart-hit"
                  {...bind(m.month, {
                    title: monthShortName(m.month),
                    rows: [
                      {
                        label: SERIES_NAME[series],
                        value: formatCurrency(values[i]),
                        color: `var(--bk-${tone})`,
                      },
                    ],
                  })}
                />
              ))}
            </>
          );
        }}
      </MiniSvg>
      {tooltip}
    </>
  );
}

interface HeroSparklineProps {
  /** `DashboardStats.hero.monthEnds`. */
  readonly monthEnds: readonly { label: string; total: number }[];
  /** Selected account name; omitted for "All accounts". */
  readonly accountName?: string | null;
}

/**
 * Hero month-end balance sparkline (spec 7.4): month labels below, end dot, no
 * end-value label (the figure beside it states it). White on the hero fill.
 */
export function HeroSparkline({
  monthEnds,
  accountName = null,
}: HeroSparklineProps): React.JSX.Element {
  const label = monthEnds.length
    ? `Month-end ${accountName ? `${accountName} balance` : "total balance"}, ${monthEnds[0].label} to ${monthEnds[monthEnds.length - 1].label}`
    : "Month-end total balance";
  return (
    <MiniSvg variant="hero" ariaLabel={label}>
      {({ width: w, height: h }) => {
        const v = monthEnds.map((m) => m.total);
        const n = v.length;
        if (n === 0) return null;
        const padX = 14;
        const top = 8;
        const bottom = h - 22;
        const lo = Math.min(...v);
        const hi = Math.max(...v);
        const span = hi - lo || 1;
        const x = (i: number): number =>
          n === 1 ? w / 2 : padX + (i * (w - 2 * padX)) / (n - 1);
        const y = (val: number): number =>
          bottom - ((val - lo) / span) * (bottom - top);
        const line = v
          .map(
            (val, i) =>
              `${i ? "L" : "M"}${x(i).toFixed(1)},${y(val).toFixed(1)}`
          )
          .join(" ");
        return (
          <>
            <g className="bk-mini-draw">
              <path
                d={`${line} L${x(n - 1).toFixed(1)},${bottom} L${x(0).toFixed(1)},${bottom} Z`}
                className="bk-hero-area"
              />
              <path d={line} className="bk-hero-line" />
              <circle
                cx={x(n - 1)}
                cy={y(v[n - 1])}
                r={4}
                className="bk-hero-dot"
              />
            </g>
            {monthEnds.map((m, i) => (
              <text
                key={m.label + i}
                x={x(i)}
                y={h - 4}
                textAnchor="middle"
                className="bk-hero-axis-label"
              >
                {m.label}
              </text>
            ))}
          </>
        );
      }}
    </MiniSvg>
  );
}
