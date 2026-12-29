"use client";

import { formatCurrency } from "@/lib/format";
import type { AverageColumn } from "@/lib/stats/dashboard";
import { useChartTooltip } from "../chart-tooltip";
import { barPath } from "../svg";
import { cn } from "@/lib/utils";

import { MiniSvg, type MiniTone } from "./mini-svg";

type AverageSeries = "income" | "expenses" | "net";

const TONE: Record<AverageSeries, MiniTone> = {
  income: "income",
  expenses: "spend",
  net: "net",
};

interface AverageColumnsProps {
  /** `DashboardStats.averages.columns` (complete months plus the incomplete one). */
  readonly columns: readonly AverageColumn[];
  readonly series: AverageSeries;
  /** The complete-months average of the same series (`averages.income` etc.). */
  readonly average: number;
}

/**
 * Monthly-average mini columns (spec 7.6a), 84px tall: 1px baseline, month
 * labels, dashed average line labelled "avg" in a 30px right gutter. The
 * incomplete month is outlined and lightly filled ("so far, not in the
 * average"); a negative month drops below the baseline in --bk-negative.
 * Columns rise from the baseline in 400ms.
 */
export function AverageColumns({
  columns,
  series,
  average,
}: AverageColumnsProps): React.JSX.Element {
  const tone = TONE[series];
  const name =
    series === "income"
      ? "Income"
      : series === "expenses"
        ? "Expenses"
        : "Net cash flow";
  const markerColor = (v: number, full: boolean): string =>
    v < 0 ? "var(--bk-negative)" : `var(--bk-${tone}${full ? "" : "-soft"})`;
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MiniSvg
        variant="avg"
        ariaLabel={`${name} per month with the average of ${formatCurrency(average)}`}
      >
        {({ width: w, height: h }) => {
          const n = columns.length;
          if (n === 0) return null;
          const values = columns.map((c) => c[series]);
          const gutter = 30;
          const plotW = w - gutter;
          const top = 6;
          const base = h - 20;
          const hi = Math.max(...values, average) * 1.06 || 1;
          const lo = Math.min(0, ...values);
          const y = (v: number): number =>
            base - (v / (hi - lo)) * (base - top);
          const slot = plotW / n;
          const bw = Math.min(40, slot * 0.64);
          const lastIdx = n - 1;
          return (
            <g>
              {columns.map((c, i) =>
                c.month === activeKey ? (
                  <rect
                    key={c.month}
                    x={i * slot}
                    y={0}
                    width={slot}
                    height={h}
                    className="bk-chart-band"
                  />
                ) : null
              )}
              {columns.map((c, i) => {
                const v = values[i];
                const bx = i * slot + (slot - bw) / 2;
                const now = i === lastIdx;
                const part = c.incomplete;
                const negative = v < 0;
                let shape: React.JSX.Element;
                if (part && !negative) {
                  shape = (
                    <path
                      d={barPath(
                        bx + 0.75,
                        y(v) + 0.75,
                        bw - 1.5,
                        base - y(v) - 0.75,
                        3
                      )}
                      className={`bk-avg-bar bk-avg-bar--part bk-avg-bar--part-${tone}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                    />
                  );
                } else if (negative) {
                  shape = (
                    <path
                      d={barPath(bx, base, bw, y(v) - base, 3, true)}
                      className="bk-avg-bar bk-avg-bar--neg"
                      style={{ animationDelay: `${i * 30}ms` }}
                    />
                  );
                } else {
                  shape = (
                    <path
                      d={barPath(bx, y(v), bw, base - y(v), 3)}
                      className={cn(
                        "bk-avg-bar",
                        `bk-avg-bar--${tone}`,
                        now && "bk-avg-bar--now"
                      )}
                      style={{ animationDelay: `${i * 30}ms` }}
                    />
                  );
                }
                return (
                  <g key={c.month}>
                    {shape}
                    <text
                      x={bx + bw / 2}
                      y={h - 4}
                      textAnchor="middle"
                      className={
                        now ? "bk-avg-month bk-avg-month--now" : "bk-avg-month"
                      }
                    >
                      {c.label}
                    </text>
                  </g>
                );
              })}
              <line
                x1={0}
                y1={base + 0.5}
                x2={plotW}
                y2={base + 0.5}
                className="bk-mini-axis"
              />
              <line
                x1={0}
                y1={y(average)}
                x2={plotW + 2}
                y2={y(average)}
                className="bk-avg-line"
              />
              <text
                x={w}
                y={y(average) + 4}
                textAnchor="end"
                className="bk-avg-line-label"
              >
                avg
              </text>
              {columns.map((c, i) => (
                <rect
                  key={c.month}
                  x={i * slot}
                  y={0}
                  width={slot}
                  height={h}
                  className="bk-chart-hit"
                  {...bind(c.month, {
                    title: c.label,
                    rows: [
                      {
                        label: name,
                        value: formatCurrency(values[i]),
                        color: markerColor(
                          values[i],
                          c.incomplete || i === lastIdx
                        ),
                      },
                    ],
                    note: c.incomplete
                      ? "So far, not in the average"
                      : undefined,
                  })}
                />
              ))}
            </g>
          );
        }}
      </MiniSvg>
      {tooltip}
    </>
  );
}
