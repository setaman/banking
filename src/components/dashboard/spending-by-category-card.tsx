"use client";

import { useId } from "react";

import { Panel } from "@/components/shared/panel";
import { formatCurrency, formatCurrencyWhole } from "@/lib/format";
import { categoryColorVar } from "@/lib/stats/category-colors";
import type { CategoryGroup } from "@/lib/stats/category-groups";

export interface SpendingByCategoryCardProps {
  readonly groups: readonly CategoryGroup[];
  readonly total: number;
  /** Card subtitle, e.g. "November 2026". */
  readonly periodLabel: string;
}

const SIZE = 160;
const CENTRE = SIZE / 2;
const RADIUS = 60;
const STROKE = 22;
const SEGMENT_GAP = 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function Donut({
  groups,
  total,
}: {
  groups: readonly CategoryGroup[];
  total: number;
}): React.JSX.Element {
  const maskId = `${useId().replace(/[^a-zA-Z0-9]/g, "")}-sweep`;
  const starts: number[] = [];
  groups.reduce((acc, g) => {
    starts.push(acc);
    return acc + g.share * CIRCUMFERENCE;
  }, 0);
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={SIZE}
      height={SIZE}
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        {/* Alpha mask whose stroke is drawn clockwise from 12 o'clock. */}
        <mask id={maskId} style={{ maskType: "alpha" }}>
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={RADIUS}
            strokeWidth={STROKE + 4}
            pathLength={1}
            strokeDasharray="1 1"
            transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
            className="bk-donut-sweep"
          />
        </mask>
      </defs>
      <circle
        cx={CENTRE}
        cy={CENTRE}
        r={RADIUS}
        strokeWidth={STROKE}
        className="bk-donut-bg"
      />
      <g mask={`url(#${maskId})`}>
        <g transform={`rotate(-90 ${CENTRE} ${CENTRE})`}>
          {groups.map((g, i) => {
            const length = g.share * CIRCUMFERENCE;
            const visible = Math.max(1, length - SEGMENT_GAP);
            const dashOffset = -starts[i];
            return (
              <circle
                key={g.key}
                cx={CENTRE}
                cy={CENTRE}
                r={RADIUS}
                strokeWidth={STROKE}
                strokeDasharray={`${visible.toFixed(2)} ${(CIRCUMFERENCE - visible).toFixed(2)}`}
                strokeDashoffset={dashOffset.toFixed(2)}
                className="bk-donut-seg"
                style={{ stroke: categoryColorVar(g.label) }}
              >
                <title>{`${g.label} ${formatCurrency(g.amount)}`}</title>
              </circle>
            );
          })}
        </g>
      </g>
      <text x={CENTRE} y={CENTRE} className="bk-donut-center-amount">
        {formatCurrencyWhole(total)}
      </text>
      <text x={CENTRE} y={CENTRE + 16} className="bk-donut-center-label">
        spent
      </text>
    </svg>
  );
}

/**
 * Spending by category (spec 8.6): fixed 160px donut with the shared
 * category groups and a legend whose amounts equal the money flow's. The
 * total appears only in the donut centre; the subtitle states the period.
 * The Other row lists what it includes.
 */
export function SpendingByCategoryCard({
  groups,
  total,
  periodLabel,
}: SpendingByCategoryCardProps): React.JSX.Element {
  return (
    <Panel
      title="Spending by category"
      description={periodLabel}
      className="bk-span-4 bk-md-span-12 bk-cat"
    >
      {groups.length === 0 ? (
        <p className="bk-flow-empty">No spending in this period.</p>
      ) : (
        <div className="bk-cat-body">
          <div
            className="bk-donut"
            role="img"
            aria-label={`Donut chart of spending by category, total ${formatCurrency(total)}`}
          >
            <Donut groups={groups} total={total} />
          </div>
          <ul className="bk-catlegend">
            {groups.map((g) => (
              <li key={g.key} className="bk-catleg-item">
                <div className="bk-catleg-row">
                  <span
                    className="bk-catleg-dot"
                    style={{ background: categoryColorVar(g.label) }}
                    aria-hidden="true"
                  />
                  <span className="bk-catleg-name">{g.label}</span>
                  <span className="bk-catleg-amount">
                    {formatCurrency(g.amount)}
                  </span>
                  <span className="bk-catleg-pct">{`${g.percent}\u00a0%`}</span>
                </div>
                {g.includes.length > 0 ? (
                  <div className="bk-catleg-note">
                    {`Includes ${g.includes
                      .map((i) => `${i.category} ${formatCurrency(i.amount)}`)
                      .join(", ")}`}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
