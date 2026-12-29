"use client";

import { useChartTooltip } from "@/components/charts/chart-tooltip";
import { ChartText, MeasuredSvg, barPath } from "@/components/charts/svg";
import { InsightCard } from "@/components/shared/insight-card";
import { formatCurrency, splitMoney } from "@/lib/format";
import { niceStep } from "@/lib/charts/scales";
import type { InsightGate, VolatilityInsight } from "@/lib/stats/insights";

import { wholeInteger } from "./lower-card-utils";

interface ExpenseVolatilityCardProps {
  /** `InsightsData.volatility`: the card renders the insufficient state itself. */
  gate: InsightGate<VolatilityInsight>;
  className?: string;
}

const MINUS = "−";

/** "+250 €", "−250 €", "±0 €" (whole euros, signed). */
function signedWhole(n: number): string {
  return `${n > 0 ? "+" : n < 0 ? MINUS : "±"}${wholeInteger(Math.abs(n))} €`;
}

/** Deviation chart (spec 7.50): months as columns from the average line. */
function DeviationChart({
  data,
}: {
  data: VolatilityInsight;
}): React.JSX.Element {
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MeasuredSvg ariaLabel={data.ariaLabel}>
        {({ width: W, height: H }) => {
          const left = 48;
          const gutter = 28;
          const top = 8;
          const bottom = H - 22;
          const plotR = W - gutter;
          const dev = data.months.map((m) => m.deviation);
          const maxAbs = Math.max(data.sigma, ...dev.map(Math.abs)) * 1.1 || 1;
          const step = niceStep(maxAbs, 2);
          const lim = Math.ceil(maxAbs / step) * step;
          const y = (v: number): number =>
            top + ((lim - v) / (2 * lim)) * (bottom - top);
          const ticks: number[] = [];
          for (let t = -lim; t <= lim + 1e-6; t += step) {
            if (Math.abs(t) > 1e-6) ticks.push(t);
          }
          const n = data.months.length;
          const slot = (plotR - left) / n;
          const bw = Math.min(24, slot * 0.5);
          return (
            <g>
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={left}
                    y1={y(t)}
                    x2={plotR}
                    y2={y(t)}
                    className="bk-chart-grid"
                  />
                  <ChartText x={left - 6} y={y(t) + 4} textAnchor="end">
                    {signedWhole(t)}
                  </ChartText>
                </g>
              ))}
              <rect
                x={left}
                y={y(data.sigma)}
                width={plotR - left}
                height={y(-data.sigma) - y(data.sigma)}
                className="bk-dev-band"
              />
              {data.months.map((c, i) =>
                c.month === activeKey ? (
                  <rect
                    key={c.month}
                    x={left + slot * i}
                    y={0}
                    width={slot}
                    height={bottom}
                    className="bk-chart-band"
                  />
                ) : null
              )}
              {data.months.map((m, i) => {
                const cx = left + slot * i + slot / 2;
                const v = m.deviation;
                const d =
                  v >= 0
                    ? barPath(cx - bw / 2, y(v), bw, y(0) - y(v), 3)
                    : barPath(cx - bw / 2, y(0), bw, y(v) - y(0), 3, true);
                return (
                  <g key={m.month}>
                    <path
                      d={d}
                      className={
                        m.outside ? "bk-dev-bar bk-dev-bar--out" : "bk-dev-bar"
                      }
                    />
                    <ChartText x={cx} y={H - 6} textAnchor="middle">
                      {m.shortLabel}
                    </ChartText>
                  </g>
                );
              })}
              <line
                x1={left}
                y1={y(0)}
                x2={plotR + 2}
                y2={y(0)}
                className="bk-dev-avg"
              />
              <ChartText x={left - 6} y={y(0) + 4} textAnchor="end">
                {wholeInteger(data.mean)}
              </ChartText>
              <text
                x={W}
                y={y(0) + 4}
                textAnchor="end"
                className="bk-dev-avg-label"
              >
                avg
              </text>
              {data.months.map((m, i) => (
                <rect
                  key={m.month}
                  x={left + slot * i}
                  y={0}
                  width={slot}
                  height={H}
                  className="bk-chart-hit"
                  {...bind(m.month, {
                    title: m.label,
                    rows: [
                      {
                        label: "Spending",
                        value: formatCurrency(m.spending),
                        color: m.outside
                          ? "var(--bk-spend)"
                          : "var(--bk-spend-soft)",
                      },
                      { label: "vs average", value: m.deviationText },
                    ],
                  })}
                />
              ))}
            </g>
          );
        }}
      </MeasuredSvg>
      {tooltip}
    </>
  );
}

/** "How steady is your spending?" (spec 9.2, 7.50). */
export function ExpenseVolatilityCard({
  gate,
  className,
}: ExpenseVolatilityCardProps): React.JSX.Element {
  const question = "How steady is your spending?";
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="ins-volatility"
        question={question}
        insufficient={gate}
        className={className}
      />
    );
  }
  const d = gate.data;
  const { integer, fraction } = splitMoney(d.sigma);
  return (
    <InsightCard
      id="ins-volatility"
      question={question}
      value={
        <>
          ±{integer}
          <span className="bk-frac">{fraction}</span>
        </>
      }
      unitLabel="typical swing"
      sentence={d.sentence}
      fill
      className={className}
      chart={
        <>
          <ul className="bk-legend">
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--dev-bar" />
              Month vs average
            </li>
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--dev-band" />
              Typical range
            </li>
          </ul>
          <DeviationChart data={d} />
        </>
      }
    />
  );
}
