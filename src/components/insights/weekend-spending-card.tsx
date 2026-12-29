"use client";

import { useChartTooltip } from "@/components/charts/chart-tooltip";
import { ChartText, MeasuredSvg, barPath } from "@/components/charts/svg";
import { InsightCard } from "@/components/shared/insight-card";
import { compactEuro, niceStep } from "@/lib/charts/scales";
import { formatCurrency } from "@/lib/format";
import type { InsightGate, WeekdayInsight } from "@/lib/stats/insights";

import { emphasize } from "./lower-card-utils";
import { TextTip } from "./text-tip";

interface WeekendSpendingCardProps {
  /** `InsightsData.weekday`: the card renders the insufficient state itself. */
  gate: InsightGate<WeekdayInsight>;
  className?: string;
}

/** Mon to Sun columns, weekend in full colour (spec 9.2). */
function WeekdayChart({ data }: { data: WeekdayInsight }): React.JSX.Element {
  const { activeKey, bind, tooltip } = useChartTooltip();
  return (
    <>
      <MeasuredSvg ariaLabel={data.ariaLabel}>
        {({ width: W, height: H }) => {
          const left = 34;
          const top = 8;
          const bottom = H - 22;
          const max = Math.max(...data.columns.map((c) => c.average), 1);
          const step = niceStep(max, 3);
          const hi = Math.ceil(max / step) * step;
          const y = (v: number): number => bottom - (v / hi) * (bottom - top);
          const slot = (W - left) / 7;
          const bw = Math.min(24, slot * 0.56);
          const ticks: number[] = [];
          for (let t = 0; t <= hi + 1e-6; t += step) ticks.push(t);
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
              {data.columns.map((c, i) =>
                c.label === activeKey ? (
                  <rect
                    key={c.label}
                    x={left + slot * i}
                    y={0}
                    width={slot}
                    height={bottom}
                    className="bk-chart-band"
                  />
                ) : null
              )}
              {data.columns.map((c, i) => {
                const cx = left + slot * i + slot / 2;
                return (
                  <g key={c.label}>
                    <path
                      d={barPath(
                        cx - bw / 2,
                        y(c.average),
                        bw,
                        y(0) - y(c.average),
                        3
                      )}
                      className={
                        c.weekend ? "bk-wk-col bk-wk-col--weekend" : "bk-wk-col"
                      }
                    />
                    <ChartText
                      x={cx}
                      y={H - 6}
                      textAnchor="middle"
                      className={c.weekend ? "bk-wk-label--weekend" : undefined}
                    >
                      {c.label}
                    </ChartText>
                  </g>
                );
              })}
              {data.columns.map((c, i) => (
                <rect
                  key={c.label}
                  x={left + slot * i}
                  y={0}
                  width={slot}
                  height={H}
                  className="bk-chart-hit"
                  {...bind(c.label, {
                    title: c.label,
                    rows: [
                      {
                        label: "Per spending day",
                        value: formatCurrency(c.average),
                        color: c.weekend
                          ? "var(--bk-spend)"
                          : "var(--bk-spend-soft)",
                      },
                      { label: "Days with spending", value: String(c.days) },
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

/** "Do you spend more at weekends?" (spec 9.2). */
export function WeekendSpendingCard({
  gate,
  className,
}: WeekendSpendingCardProps): React.JSX.Element {
  const question = "Do you spend more at weekends?";
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="ins-weekday"
        question={question}
        insufficient={gate}
        className={className}
      />
    );
  }
  const d = gate.data;
  const [num, ...rest] = d.differenceText.split(/[\s ]+/);
  return (
    <InsightCard
      id="ins-weekday"
      question={question}
      value={
        <>
          {num}
          {rest.length > 0 ? (
            <span className="bk-frac">{` ${rest.join(" ")}`}</span>
          ) : null}
        </>
      }
      unitLabel="per weekend day"
      sentence={
        <TextTip
          tip={`Without regular payments: ${formatCurrency(d.weekendWithoutRegular.average)} a weekend day, ${formatCurrency(d.weekdayWithoutRegular.average)} a weekday`}
        >
          {emphasize(d.sentence, [
            formatCurrency(d.weekend.average),
            formatCurrency(d.weekday.average),
          ])}
        </TextTip>
      }
      fill
      className={className}
      chart={
        <>
          <ul className="bk-legend">
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--wk-day" />
              Weekday
            </li>
            <li className="bk-legend-item">
              <span className="bk-legend-swatch bk-legend-swatch--wk-end" />
              Weekend
            </li>
          </ul>
          <WeekdayChart data={d} />
        </>
      }
    />
  );
}
