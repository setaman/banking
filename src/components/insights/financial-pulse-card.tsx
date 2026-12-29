"use client";

import { useChartTooltip } from "@/components/charts/chart-tooltip";
import { ChartText, MeasuredSvg, barPath } from "@/components/charts/svg";
import { InsightCard } from "@/components/shared/insight-card";
import { compactEuro, niceStep } from "@/lib/charts/scales";
import {
  formatCurrency,
  formatCurrencySigned,
  formatCurrencyWhole,
} from "@/lib/format";
import type { InsightGate, LastThirtyDaysInsight } from "@/lib/stats/insights";

import { dayLabel, wholeInteger } from "./lower-card-utils";

interface FinancialPulseCardProps {
  /** `InsightsData.lastThirtyDays`: the card renders the insufficient state itself. */
  gate: InsightGate<LastThirtyDaysInsight>;
  className?: string;
}

/** Estimated width of an 11px 500 tabular label, for the income-lane fit test. */
const labelWidth = (text: string): number => text.length * 6.4;

/**
 * Last 30 days (spec 7.51, 7.52): daily spending columns, the single largest
 * day drawn broken when it exceeds the scale, an income lane above the plot.
 */
function PulseChart({
  data,
}: {
  data: LastThirtyDaysInsight;
}): React.JSX.Element {
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MeasuredSvg ariaLabel={data.ariaLabel}>
        {({ width: W, height: H }) => {
          const left = 34;
          const laneH = 16;
          const top = laneH + 18;
          const bottom = H - 22;
          const days = data.days;
          // Scale to the second-highest day; only the highest can exceed it.
          const sorted = days.map((d) => d.spend).sort((a, b) => b - a);
          const second = sorted[1] ?? 0;
          const step = niceStep(Math.max(second, 1) * 1.1, 3);
          const cap = Math.max(step, Math.ceil((second * 1.1) / step) * step);
          const y = (v: number): number =>
            bottom - (Math.min(v, cap) / cap) * (bottom - top);
          const slot = (W - left) / days.length;
          const bw = Math.max(3, Math.min(24, slot * 0.62));
          const laneY = laneH / 2;
          const ticks: number[] = [];
          for (let t = 0; t <= cap + 1e-6; t += step) ticks.push(t);

          // Income labels: largest first, right of the dot, else left, never overlapping.
          const incomes = days
            .map((d, i) => ({ i, cx: left + slot * i + slot / 2, v: d.income }))
            .filter((d) => d.v > 0);
          const placed: [number, number][] = [];
          const labels: {
            cx: number;
            text: string;
            anchor: "start" | "end";
          }[] = [];
          [...incomes]
            .sort((a, b) => b.v - a.v)
            .forEach((inc) => {
              const text = `+${formatCurrencyWhole(inc.v)}`;
              const w = labelWidth(text);
              const fits = (a: number, b: number): boolean =>
                a >= left &&
                b <= W &&
                placed.every(([p, q]) => b + 6 <= p || a - 6 >= q) &&
                incomes.every((o) => o === inc || o.cx + 5 < a || o.cx - 5 > b);
              if (fits(inc.cx + 8, inc.cx + 8 + w)) {
                placed.push([inc.cx + 8, inc.cx + 8 + w]);
                labels.push({ cx: inc.cx + 8, text, anchor: "start" });
              } else if (fits(inc.cx - 8 - w, inc.cx - 8)) {
                placed.push([inc.cx - 8 - w, inc.cx - 8]);
                labels.push({ cx: inc.cx - 8, text, anchor: "end" });
              }
            });

          const weekly = (iso: string): boolean =>
            [1, 8, 15, 22].includes(Number(iso.slice(8, 10)));
          const last = days.length - 1;
          return (
            <g>
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={left}
                    y1={y(t)}
                    x2={W}
                    y2={y(t)}
                    className={t === 0 ? "bk-chart-axis" : "bk-chart-grid"}
                  />
                  <ChartText x={left - 6} y={y(t) + 4} textAnchor="end">
                    {compactEuro(t)}
                  </ChartText>
                </g>
              ))}
              <line
                x1={left}
                y1={laneY}
                x2={W}
                y2={laneY}
                className="bk-pulse-lane"
              />
              {days.map((c, i) =>
                c.date === activeKey ? (
                  <rect
                    key={c.date}
                    x={left + slot * i}
                    y={0}
                    width={slot}
                    height={bottom}
                    className="bk-chart-band"
                  />
                ) : null
              )}
              {days.map((d, i) => {
                const cx = left + slot * i + slot / 2;
                const broken = d.spend > cap;
                const by = top + 10;
                const showLabel =
                  weekly(d.date) || (i === last && slot * 6 >= 64);
                return (
                  <g key={d.date}>
                    {d.spend > 0 ? (
                      <path
                        d={barPath(
                          cx - bw / 2,
                          y(d.spend),
                          bw,
                          y(0) - y(d.spend),
                          2
                        )}
                        className={
                          broken
                            ? "bk-pulse-col bk-pulse-col--peak"
                            : "bk-pulse-col"
                        }
                      />
                    ) : null}
                    {broken ? (
                      <>
                        <line
                          x1={cx - bw / 2 - 2}
                          y1={by + 3}
                          x2={cx + bw / 2 + 2}
                          y2={by - 1}
                          className="bk-pulse-break"
                        />
                        <line
                          x1={cx - bw / 2 - 2}
                          y1={by + 8}
                          x2={cx + bw / 2 + 2}
                          y2={by + 4}
                          className="bk-pulse-break"
                        />
                        <ChartText
                          x={Math.max(cx, left + 4)}
                          y={top - 6}
                          textAnchor={cx - left < 30 ? "start" : "middle"}
                          className="bk-chart-text--strong"
                        >
                          {formatCurrencyWhole(d.spend)}
                        </ChartText>
                      </>
                    ) : null}
                    {d.income > 0 ? (
                      <circle
                        cx={cx}
                        cy={laneY}
                        r={3}
                        className="bk-pulse-income"
                      />
                    ) : null}
                    {showLabel ? (
                      <ChartText
                        x={cx}
                        y={H - 6}
                        textAnchor={i === last ? "end" : "middle"}
                      >
                        {dayLabel(d.date)}
                      </ChartText>
                    ) : null}
                  </g>
                );
              })}
              {labels.map((l) => (
                <text
                  key={`${l.cx}-${l.text}`}
                  x={l.cx}
                  y={laneY + 4}
                  textAnchor={l.anchor}
                  className="bk-pulse-income-label"
                >
                  {l.text}
                </text>
              ))}
              {days.map((d, i) => (
                <rect
                  key={d.date}
                  x={left + slot * i}
                  y={0}
                  width={slot}
                  height={H}
                  className="bk-chart-hit"
                  {...bind(d.date, {
                    title: dayLabel(d.date),
                    rows: [
                      {
                        label: "Spent",
                        value: formatCurrency(d.spend),
                        color:
                          d.spend > cap
                            ? "var(--bk-spend)"
                            : "var(--bk-spend-soft)",
                      },
                      ...(d.income > 0
                        ? [
                            {
                              label: "Received",
                              value: formatCurrencySigned(d.income),
                              color: "var(--bk-income)",
                            },
                          ]
                        : []),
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

/** "What did the last 30 days look like?" (spec 9.2, 7.51, 7.52). */
export function FinancialPulseCard({
  gate,
  className,
}: FinancialPulseCardProps): React.JSX.Element {
  const question = "What did the last 30 days look like?";
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="ins-last-30-days"
        question={question}
        insufficient={gate}
        className={className}
      />
    );
  }
  const d = gate.data;
  return (
    <InsightCard
      id="ins-last-30-days"
      question={question}
      basis={d.metaText}
      value={
        <>
          {wholeInteger(d.median)}
          <span className="bk-frac">{" €"}</span>
        </>
      }
      unitLabel="on a typical day"
      sentence={d.sentence}
      fill
      className={className}
      chart={
        <>
          <ul className="bk-legend">
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--pulse-col" />
              Spending per day
            </li>
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--pulse-income" />
              Income received
            </li>
          </ul>
          <PulseChart data={d} />
        </>
      }
    />
  );
}
