"use client";

import { MeasuredSvg } from "@/components/charts/svg";
import { InsightCard } from "@/components/shared/insight-card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import type { InsightGate, SafetyNetInsight } from "@/lib/stats/insights";
import { cn } from "@/lib/utils";

const QUESTION = "How long would your money last without income?";
const MAX = 12;
const TRACK_Y = 20;
const TRACK_H = 8;
const GAP = 2;

const ZONES = [
  { from: 0, to: 3, name: "Building up" },
  { from: 3, to: 6, name: "Good" },
  { from: 6, to: 12, name: "Excellent" },
] as const;

interface SafetyNetCardProps {
  /** `safetyNet` from `getInsights()`; omit while loading. */
  gate?: InsightGate<SafetyNetInsight>;
  loading?: boolean;
  className?: string;
}

/**
 * Zone meter (spec 7.49): 0 to 12 months in three zones with the fill in the
 * status colour. The value itself is not printed; the card's number states it.
 */
function ZoneMeter({ data }: { data: SafetyNetInsight }): React.JSX.Element {
  const v = data.months;
  const valueText = `${data.monthsText} months, ${data.statusLabel.toLowerCase()}`;
  return (
    <div
      className="bk-zone-meter"
      role="meter"
      aria-label="Months of cover"
      aria-valuemin={0}
      aria-valuemax={MAX}
      aria-valuenow={Math.min(Math.round(v * 10) / 10, MAX)}
      aria-valuetext={valueText}
    >
      <MeasuredSvg>
        {({ width: W, height: H }) => {
          const sx = (m: number): number => (Math.min(m, MAX) / MAX) * W;
          return (
            <>
              {ZONES.map((z, i) => {
                const first = i === 0;
                const lastZone = i === ZONES.length - 1;
                const zx = sx(z.from) + (first ? 0 : GAP / 2);
                const zw =
                  sx(z.to) -
                  sx(z.from) -
                  (first ? 0 : GAP / 2) -
                  (lastZone ? 0 : GAP / 2);
                const fw = Math.max(0, Math.min(sx(v), zx + zw) - zx);
                const on = v >= z.from && (v < z.to || lastZone);
                return (
                  <g key={z.name}>
                    <rect
                      className="bk-zone"
                      x={zx}
                      y={TRACK_Y}
                      width={zw}
                      height={TRACK_H}
                      rx={4}
                    />
                    {fw > 0 ? (
                      <rect
                        className={`bk-zone-fill--${data.statusTone}`}
                        x={zx}
                        y={TRACK_Y}
                        width={fw}
                        height={TRACK_H}
                        rx={Math.min(4, fw / 2)}
                      />
                    ) : null}
                    <text
                      className={cn("bk-chart-text", on && "bk-zone-label--on")}
                      x={zx}
                      y={12}
                    >
                      {z.name}
                    </text>
                  </g>
                );
              })}
              <text className="bk-chart-text" x={0} y={H - 4}>
                0
              </text>
              <text
                className="bk-chart-text"
                x={sx(3)}
                y={H - 4}
                textAnchor="middle"
              >
                3
              </text>
              <text
                className="bk-chart-text"
                x={sx(6)}
                y={H - 4}
                textAnchor="middle"
              >
                6
              </text>
              <text className="bk-chart-text" x={W} y={H - 4} textAnchor="end">
                12 months
              </text>
            </>
          );
        }}
      </MeasuredSvg>
    </div>
  );
}

/**
 * "How long would your money last without income?" (spec 9.2 card 3): months
 * of cover, status badge, zone meter, and the two inputs as facts.
 */
export function SafetyNetCard({
  gate,
  loading = false,
  className,
}: SafetyNetCardProps): React.JSX.Element {
  if (loading || !gate) {
    return (
      <InsightCard
        id="insight-safety"
        question={QUESTION}
        loading
        className={className}
      />
    );
  }
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="insight-safety"
        question={QUESTION}
        insufficient={gate}
        className={className}
      />
    );
  }
  const d = gate.data;
  return (
    <InsightCard
      id="insight-safety"
      question={QUESTION}
      className={className}
      value={
        <>
          {d.monthsText}
          <span className="bk-frac">&nbsp;months</span>
        </>
      }
      badge={<Badge variant={d.statusTone}>{d.statusLabel}</Badge>}
      sentence={d.sentence}
      chart={<ZoneMeter data={d} />}
      facts={[
        {
          id: "balance",
          label: "Total balance today",
          value: formatCurrency(d.balance),
        },
        {
          id: "spending",
          label: `Average monthly spending, ${d.spanLabel}`,
          value: formatCurrency(d.avgMonthlySpending),
        },
      ]}
    />
  );
}
