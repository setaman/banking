"use client";

import { formatPercent } from "@/lib/format";
import { monthShortName } from "@/lib/stats/complete-months";
import type { SparkMonth } from "@/lib/stats/dashboard";
import { useChartTooltip } from "../chart-tooltip";
import { barPath } from "../svg";

import { MiniSvg } from "./mini-svg";

interface RateColumnsProps {
  /** `DashboardStats.sparkMonths`; the last entry is the current month. */
  readonly months: readonly Pick<SparkMonth, "month" | "savingsRate">[];
}

/**
 * Savings-rate columns (spec 8.6): one per month filling the 64px slot, 6px
 * gaps, zero baseline, top = max rounded up to 10 %. Previous months
 * `--bk-net-soft`, current `--bk-net`. A rate of 0 or below is a 2px stub (negative in --bk-negative).
 */
export function RateColumns({ months }: RateColumnsProps): React.JSX.Element {
  const last = months.length - 1;
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MiniSvg variant="slot" ariaLabel="Savings rate per month">
        {({ width: w, height: h }) => {
          const n = months.length;
          if (n === 0) return null;
          const rates = months.map((m) => m.savingsRate ?? 0);
          const max = Math.max(10, Math.ceil(Math.max(...rates) / 10) * 10);
          const gap = 6;
          const bw = (w - gap * (n - 1)) / n;
          return (
            <g>
              {months.map((c, i) =>
                c.month === activeKey ? (
                  <rect
                    key={c.month}
                    x={i * (bw + gap) - gap / 2}
                    y={0}
                    width={bw + gap}
                    height={h}
                    className="bk-chart-band"
                  />
                ) : null
              )}
              {months.map((m, i) => {
                const bx = i * (bw + gap);
                const r = m.savingsRate;
                if (r === null) return null;
                if (r <= 0) {
                  return (
                    <rect
                      key={m.month}
                      x={bx}
                      y={h - 2}
                      width={bw}
                      height={2}
                      className={r < 0 ? "bk-rate-col--neg" : "bk-rate-col"}
                    />
                  );
                }
                const ch = Math.max(2, (r / max) * h);
                return (
                  <path
                    key={m.month}
                    d={barPath(bx, h - ch, bw, ch, 3)}
                    className={
                      i === last
                        ? "bk-rate-col bk-rate-col--now"
                        : "bk-rate-col"
                    }
                    style={{ animationDelay: `${i * 40}ms` }}
                  />
                );
              })}
              {months.map((m, i) => {
                const r = m.savingsRate;
                return (
                  <rect
                    key={m.month}
                    x={i * (bw + gap) - gap / 2}
                    y={0}
                    width={bw + gap}
                    height={h}
                    className="bk-chart-hit"
                    {...bind(m.month, {
                      title: monthShortName(m.month),
                      rows: [
                        r === null
                          ? { label: "Savings rate", value: "No income" }
                          : {
                              label: "Savings rate",
                              value: formatPercent(r),
                              color:
                                r < 0
                                  ? "var(--bk-negative)"
                                  : i === last
                                    ? "var(--bk-net)"
                                    : "var(--bk-net-soft)",
                            },
                      ],
                    })}
                  />
                );
              })}
            </g>
          );
        }}
      </MiniSvg>
      {tooltip}
    </>
  );
}
