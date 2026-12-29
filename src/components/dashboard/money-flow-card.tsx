"use client";

import { useId } from "react";

import {
  useChartTooltip,
  type ChartTooltipContent,
} from "@/components/charts/chart-tooltip";
import { Panel } from "@/components/shared/panel";
import { useMeasuredSize } from "@/components/charts/use-measured-size";
import { formatCurrency, formatPercent } from "@/lib/format";
import { resolveCollisions } from "@/lib/charts/label-collision";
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
const GAP = 6;
const PAD_TOP = 4;
/** Baseline spacing of single-line labels (spec 8.6: 14px minimum). */
const LABEL_GAP = 15;
/** Room under the last label for the "x % of income" line of Saved. */
const SAVED_EXTRA = 14;

/** Right label column: name left, amount right, wider on wide cards. */
/** Name that fits the label column next to its amount (about 6px a glyph). */
function fitName(name: string, labelW: number): string {
  const max = Math.floor((labelW - 8 - 76) / 6);
  return name.length > max
    ? `${name.slice(0, Math.max(3, max - 1))}\u2026`
    : name;
}

function labelColumnWidth(width: number): number {
  return Math.round(Math.min(220, Math.max(190, width * 0.26)));
}

interface FlowNode {
  readonly key: string;
  readonly name: string;
  readonly amount: number;
  readonly color: string;
  readonly saved: boolean;
  /** Share of spending in percent; unused for Saved (share of income). */
  readonly percent: number;
  h: number;
  y: number;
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
  const { activeKey, bind, tooltip } = useChartTooltip();
  const nodes: FlowNode[] = groups.map((g) => ({
    key: g.key,
    name: g.label,
    amount: g.amount,
    color: categoryColorVar(g.label),
    saved: false,
    percent: g.percent,
    h: 0,
    y: 0,
  }));
  if (saved > 0) {
    nodes.push({
      key: "saved",
      name: "Saved",
      amount: saved,
      color: "var(--bk-primary)",
      saved: true,
      percent: 0,
      h: 0,
      y: 0,
    });
  }

  const hasIncome = income > 0;
  const nodeSum = nodes.reduce((s, n) => s + n.amount, 0);
  const scaleBase = Math.max(hasIncome ? income : 0, nodeSum) || 1;
  const bottom = height - 4;
  const k =
    (bottom - PAD_TOP - GAP * Math.max(nodes.length - 1, 0)) / scaleBase;
  const labelW = labelColumnWidth(width);
  const rx = width - labelW - NODE_W;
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

  // Label baselines go through the shared collision helper; Saved is last
  // and keeps SAVED_EXTRA px free under it for its second line.
  const labelPos = resolveCollisions(
    nodes.map((n) => ({ target: n.y + n.h / 2 + 4 })),
    LABEL_GAP,
    {
      min: 11,
      max: height - 3 - (saved > 0 ? SAVED_EXTRA : 0),
    }
  ).map((r) => r.position);

  const textX = rx + NODE_W + 8;
  const midX = (lx + NODE_W + rx) / 2;
  const savedPct =
    savingsRate !== null
      ? savingsRate
      : hasIncome
        ? (saved / income) * 100
        : null;

  const tipFor = (n: FlowNode): ChartTooltipContent => {
    const share = n.saved ? savedPct : n.percent;
    return {
      title: n.name,
      rows: [
        { label: "Amount", value: formatCurrency(n.amount), color: n.color },
        ...(share !== null
          ? [
              {
                label: n.saved ? "Share of income" : "Share of spending",
                value: n.saved ? formatPercent(share) : `${share} %`,
              },
            ]
          : []),
      ],
    };
  };
  const mark = (n: FlowNode): string =>
    cn("bk-flow-mark", n.key === activeKey && "is-active");

  const srcTops: number[] = [];
  {
    let acc = leftY;
    for (const n of nodes) {
      srcTops.push(acc);
      acc += n.amount * srcK;
    }
  }
  return (
    <>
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
                <path
                  key={n.key}
                  d={d}
                  fill={`url(#${uid}-g${i})`}
                  className={mark(n)}
                  {...bind(n.key, tipFor(n))}
                />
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
            className={mark(n)}
            {...bind(n.key, tipFor(n))}
          />
        ))}
        {nodes.map((n, i) => {
          const base = labelPos[i];
          if (n.saved) {
            return (
              <g key={n.key}>
                <text x={textX} y={base} className="bk-flow-label-saved">
                  Saved
                </text>
                <text
                  x={width}
                  y={base}
                  textAnchor="end"
                  className="bk-flow-label bk-flow-label-amount"
                >
                  {formatCurrency(n.amount)}
                </text>
                {savedPct !== null ? (
                  <text
                    x={width}
                    y={base + 14}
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
                y={base}
                className="bk-flow-label bk-flow-label-name"
              >
                {fitName(n.name, labelW)}
              </text>
              <text
                x={width}
                y={base}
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
        {nodes.map((n, i) => (
          <rect
            key={n.key}
            x={rx + NODE_W}
            y={labelPos[i] - 11}
            width={width - rx - NODE_W}
            height={LABEL_GAP + (n.saved ? SAVED_EXTRA : 0)}
            className="bk-chart-hit"
            {...bind(n.key, tipFor(n))}
          />
        ))}
      </svg>
      {tooltip}
    </>
  );
}

/**
 * Money flow card (spec 8.6): a single-level fan from Income to the shared
 * category groups plus Saved, drawn at the measured size across the full row.
 * Below 520px card width it becomes a stacked bar with a category list. Every
 * category shows its amount; Other is last and notes what it includes.
 */
export function MoneyFlowCard(props: MoneyFlowCardProps): React.JSX.Element {
  const { groups, income, spent, saved, savingsRate, periodLabel } = props;
  const [ref, size] = useMeasuredSize<HTMLDivElement>();
  const compact = size !== null && size.width < COMPACT_BELOW;
  const hasContent = groups.length > 0 || income > 0;
  const savedText =
    saved > 0 ? `${formatCurrency(saved)} saved` : "nothing saved";
  const other = groups.find((g) => g.includes.length > 0);
  // One 15px label row per node, so labels never need to overlap.
  const minHeight = Math.max(300, (groups.length + 1) * (LABEL_GAP + 5) + 40);

  return (
    <Panel
      fill
      className="bk-span-12"
      title="Money flow"
      description="Where your income went"
    >
      <div
        ref={ref}
        role="img"
        aria-label={`Money flow, ${periodLabel}: income of ${formatCurrency(income)}, ${formatCurrency(spent)} spent across ${groups.length} categories, ${savedText}`}
        className={cn("bk-chart-fill bk-flow", compact && "is-compact")}
        style={compact ? undefined : { minHeight }}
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
      {other && !compact ? (
        <p className="bk-flow-note">
          {`${other.label} includes ${other.includes
            .map((i) => `${i.category} ${formatCurrency(i.amount)}`)
            .join(", ")}`}
        </p>
      ) : null}
    </Panel>
  );
}
