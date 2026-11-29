"use client";

import { useId } from "react";

import { Panel } from "@/components/shared/panel";
import { useMeasuredSize } from "@/components/charts/use-measured-size";
import { formatCurrency, formatPercent } from "@/lib/format";
import { categoryColorVar } from "@/lib/stats/category-colors";
import type { CategoryGroup } from "@/lib/stats/category-groups";
import { cn } from "@/lib/utils";

import { MoneyFlowBar } from "./money-flow-bar";

export interface MoneyFlowCardProps {
  readonly groups: readonly CategoryGroup[];
  readonly income: number;
  readonly spent: number;
  readonly saved: number;
  /** Percent of income saved; null without income. */
  readonly savingsRate: number | null;
  /** Text after "Where your income went in". */
  readonly periodLabel: string;
}

/** Cards narrower than this switch to the stacked bar (spec 8.6). */
const COMPACT_BELOW = 520;
const LEFT_W = 84;
const NODE_W = 16;
const LABEL_W = 136;
const GAP = 6;
const PAD_TOP = 4;
const MIN_LABEL_TOP = 6;

interface FlowNode {
  readonly key: string;
  readonly name: string;
  readonly amount: number;
  readonly color: string;
  readonly saved: boolean;
  h: number;
  y: number;
  /** Label centre after the collision pass. */
  c: number;
}

interface LabelBox {
  readonly h: number;
  c: number;
}

/**
 * Label collision pass (spec 8.6): single-line labels keep 14px between
 * baselines, the two-line Saved label takes 28px. Labels are pushed down in
 * order, then pulled back up from the bottom edge, never overlapping.
 */
function resolveLabelPositions(
  boxes: LabelBox[],
  minTop: number,
  maxBottom: number
): void {
  let prev: LabelBox | null = null;
  for (const l of boxes) {
    if (prev) l.c = Math.max(l.c, prev.c + prev.h / 2 + l.h / 2 + 1);
    prev = l;
  }
  const last = boxes[boxes.length - 1];
  if (last && last.c + last.h / 2 > maxBottom) {
    last.c = maxBottom - last.h / 2;
    for (let i = boxes.length - 2; i >= 0; i--) {
      boxes[i].c = Math.min(
        boxes[i].c,
        boxes[i + 1].c - boxes[i + 1].h / 2 - boxes[i].h / 2 - 1
      );
    }
  }
  const first = boxes[0];
  if (first && first.c - first.h / 2 < minTop) {
    first.c = minTop + first.h / 2;
  }
}

interface FlowSvgProps extends MoneyFlowCardProps {
  readonly width: number;
  readonly height: number;
}

function FlowSvg({
  groups,
  income,
  saved,
  savingsRate,
  width,
  height,
}: FlowSvgProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const nodes: FlowNode[] = groups.map((g) => ({
    key: g.key,
    name: g.label,
    amount: g.amount,
    color: categoryColorVar(g.label),
    saved: false,
    h: 0,
    y: 0,
    c: 0,
  }));
  if (saved > 0) {
    nodes.push({
      key: "saved",
      name: "Saved",
      amount: saved,
      color: "var(--bk-primary)",
      saved: true,
      h: 0,
      y: 0,
      c: 0,
    });
  }

  const hasIncome = income > 0;
  const nodeSum = nodes.reduce((s, n) => s + n.amount, 0);
  const scaleBase = Math.max(hasIncome ? income : 0, nodeSum) || 1;
  const bottom = height - 4;
  const k =
    (bottom - PAD_TOP - GAP * Math.max(nodes.length - 1, 0)) / scaleBase;
  const rx = width - LABEL_W - NODE_W;
  const lx = LEFT_W;

  let y = PAD_TOP;
  for (const n of nodes) {
    n.h = Math.max(2, n.amount * k);
    n.y = y;
    y += n.h + GAP;
  }
  const rightBottom = y - GAP;
  // Ribbons leave the income bar at income scale; when spending exceeds
  // income they are squeezed so they still fit the bar.
  const srcK = hasIncome && nodeSum > income ? (income * k) / nodeSum : k;
  const leftH = hasIncome ? income * k : 0;
  const leftY = PAD_TOP + (rightBottom - PAD_TOP - leftH) / 2;

  const boxes: LabelBox[] = nodes.map((n) => ({
    h: n.saved ? 28 : 13,
    c: n.y + n.h / 2,
  }));
  resolveLabelPositions(boxes, MIN_LABEL_TOP, height - 2);

  const textX = rx + NODE_W + 8;
  const midX = (lx + NODE_W + rx) / 2;
  const savedPct =
    savingsRate !== null
      ? savingsRate
      : hasIncome
        ? (saved / income) * 100
        : null;

  const srcTops: number[] = [];
  {
    let acc = leftY;
    for (const n of nodes) {
      srcTops.push(acc);
      acc += n.amount * srcK;
    }
  }
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        {hasIncome
          ? nodes.map((n, i) => (
              <linearGradient
                key={n.key}
                id={`${uid}-g${i}`}
                x1={lx + NODE_W}
                y1={0}
                x2={rx}
                y2={0}
                gradientUnits="userSpaceOnUse"
              >
                <stop
                  offset="0%"
                  className="bk-flow-from"
                  style={{ stopColor: n.color }}
                />
                <stop
                  offset="100%"
                  className="bk-flow-to"
                  style={{ stopColor: n.color }}
                />
              </linearGradient>
            ))
          : null}
      </defs>
      {hasIncome ? (
        <rect
          x={lx}
          y={leftY}
          width={NODE_W}
          height={leftH}
          rx={4}
          className="bk-flow-bar-income"
        />
      ) : null}
      {hasIncome ? (
        <g className="bk-flow-ribbons">
          {nodes.map((n, i) => {
            const y0 = srcTops[i];
            const y1 = y0 + n.amount * srcK;
            const d =
              `M${lx + NODE_W},${y0} C${midX},${y0} ${midX},${n.y} ${rx},${n.y}` +
              ` L${rx},${n.y + n.h} C${midX},${n.y + n.h} ${midX},${y1} ${lx + NODE_W},${y1} Z`;
            return (
              <path key={n.key} d={d} fill={`url(#${uid}-g${i})`}>
                <title>{`${n.name} ${formatCurrency(n.amount)}`}</title>
              </path>
            );
          })}
        </g>
      ) : null}
      {nodes.map((n) => (
        <rect
          key={n.key}
          x={rx}
          y={n.y}
          width={NODE_W}
          height={n.h}
          rx={Math.min(3, n.h / 2)}
          style={{ fill: n.color }}
        />
      ))}
      {nodes.map((n, i) => {
        const c = boxes[i].c;
        if (n.saved) {
          return (
            <g key={n.key}>
              <text x={textX} y={c - 2} className="bk-flow-label-saved">
                Saved
              </text>
              <text
                x={width}
                y={c - 2}
                textAnchor="end"
                className="bk-flow-label bk-flow-label-amount"
              >
                {formatCurrency(n.amount)}
              </text>
              {savedPct !== null ? (
                <text
                  x={width}
                  y={c + 12}
                  textAnchor="end"
                  className="bk-flow-label"
                >
                  {formatPercent(savedPct)} of income
                </text>
              ) : null}
            </g>
          );
        }
        return (
          <g key={n.key}>
            <text
              x={textX}
              y={c + 4}
              className="bk-flow-label bk-flow-label-name"
            >
              {n.name}
            </text>
            <text
              x={width}
              y={c + 4}
              textAnchor="end"
              className="bk-flow-label bk-flow-label-amount"
            >
              {formatCurrency(n.amount)}
            </text>
          </g>
        );
      })}
      {hasIncome ? (
        <g>
          <text
            x={lx - 8}
            y={leftY + leftH / 2 - 2}
            textAnchor="end"
            className="bk-flow-label-left"
          >
            Income
          </text>
          <text
            x={lx - 8}
            y={leftY + leftH / 2 + 13}
            textAnchor="end"
            className="bk-flow-label-left-amount"
          >
            {formatCurrency(income)}
          </text>
        </g>
      ) : null}
    </svg>
  );
}

/**
 * Money flow card (spec 8.6): a single-level fan from Income to the shared
 * category groups plus Saved, drawn at the measured size. Below 520px card
 * width it becomes a stacked bar. Amounts come from the same groups as the
 * donut legend, so both always agree.
 */
export function MoneyFlowCard(props: MoneyFlowCardProps): React.JSX.Element {
  const { groups, income, spent, saved, savingsRate, periodLabel } = props;
  const [ref, size] = useMeasuredSize<HTMLDivElement>();
  const compact = size !== null && size.width < COMPACT_BELOW;
  const hasContent = groups.length > 0 || income > 0;
  const savedText =
    saved > 0 ? `${formatCurrency(saved)} saved` : "nothing saved";

  return (
    <Panel
      fill
      className="bk-span-8 bk-md-span-12"
      title="Money flow"
      description={`Where your income went in ${periodLabel}`}
    >
      <div
        ref={ref}
        role="img"
        aria-label={`Money flow, ${periodLabel}: income of ${formatCurrency(income)}, ${formatCurrency(spent)} spent across ${groups.length} categories, ${savedText}`}
        className={cn("bk-chart-fill bk-flow", compact && "is-compact")}
      >
        {!hasContent ? (
          <p className="bk-flow-empty">No income or spending in this period.</p>
        ) : size && compact ? (
          <MoneyFlowBar
            groups={groups}
            income={income}
            spent={spent}
            saved={saved}
            savingsRate={savingsRate}
          />
        ) : size ? (
          <FlowSvg {...props} width={size.width} height={size.height} />
        ) : null}
      </div>
    </Panel>
  );
}
