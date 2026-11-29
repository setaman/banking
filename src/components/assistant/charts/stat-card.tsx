import { ChevronDown, ChevronUp } from "lucide-react";

import type { VisualizationSpec } from "@/lib/ai/visualization";
import { cn } from "@/lib/utils";

export type StatSpec = Extract<VisualizationSpec, { type: "stat" }>;

interface StatCardProps {
  readonly spec: StatSpec;
}

/** Splits a pre-formatted amount ("2.986,58 €") into integer and cents. */
function splitFormatted(value: string): { integer: string; fraction: string } {
  const match = /^(.*?)(,\d{2}[\s ]?€)$/.exec(value.trim());
  return match
    ? { integer: match[1], fraction: match[2] }
    : { integer: value, fraction: "" };
}

/**
 * `stat` spec inside an answer (spec 9.5): the stat value treatment (Sora
 * 600 28px, cents at 0.72em) without an extra border. `value` and `change`
 * are strings pre-formatted by the model; no formatting happens here. The
 * change is coloured only when the model says which way it went; the arrow
 * and sign always accompany the colour.
 */
export function StatCard({ spec }: StatCardProps): React.JSX.Element {
  const { integer, fraction } = splitFormatted(spec.value);
  const Chevron = spec.trend === "down" ? ChevronDown : ChevronUp;
  return (
    <div className="bk-viz-stat">
      <p className="bk-viz-stat-label">{spec.title}</p>
      <p className="bk-viz-stat-value">
        {integer}
        {fraction ? <span className="bk-viz-stat-frac">{fraction}</span> : null}
      </p>
      {spec.change ? (
        <p className={cn("bk-viz-stat-change")}>
          {spec.trend === "up" || spec.trend === "down" ? (
            <Chevron aria-hidden="true" />
          ) : null}
          <span>{spec.change}</span>
        </p>
      ) : null}
    </div>
  );
}
