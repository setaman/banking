"use client";

import { formatPercent } from "@/lib/format";

import { useChartTooltip, type ChartTooltipRow } from "../chart-tooltip";
import { MiniSvg } from "./mini-svg";

interface RatioBarProps {
  /** Current period's expense-to-income ratio in percent; `null` without income. */
  readonly current: number | null;
  /** `DashboardStats.averages.expenseToIncomeAvg` (complete months, spec 5.5). */
  readonly average: number | null;
  /** `DashboardStats.averages.countLabel`, e.g. "5-month avg". */
  readonly countLabel: string;
}

/**
 * Expense-to-income ratio bar (spec 8.6), bottom-aligned in the 64px slot:
 * 8px track, fill in --bk-spend (turns --bk-negative above 100 %), a 2px marker
 * at the complete-months average with its label above, axis labels below.
 */
export function RatioBar({
  current,
  average,
  countLabel,
}: RatioBarProps): React.JSX.Element {
  const summary =
    current === null
      ? "Expense-to-income ratio, no income in this period"
      : `Expense-to-income ratio ${formatPercent(current)}` +
        (average === null ? "" : `, ${countLabel} ${formatPercent(average)}`);
  const { bind, tooltip } = useChartTooltip();
  const rows: ChartTooltipRow[] = [
    current === null
      ? { label: "This period", value: "No income" }
      : {
          label: "This period",
          value: `${formatPercent(current)} of income`,
          color: current > 100 ? "var(--bk-negative)" : "var(--bk-spend)",
        },
  ];
  if (average !== null) {
    rows.push({
      label: countLabel,
      value: formatPercent(average),
      color: "var(--bk-text)",
    });
  }
  return (
    <>
      <MiniSvg variant="slot" ariaLabel={summary}>
        {({ width: w, height: h }) => {
          const barH = 8;
          const barY = h - 28;
          const sx = (p: number): number =>
            (Math.min(100, Math.max(0, p)) / 100) * w;
          const over = current !== null && current > 100;
          const ax = average === null ? 0 : sx(average);
          const anchor =
            ax > w * 0.6 ? "end" : ax < w * 0.4 ? "start" : "middle";
          const labelX =
            ax + (anchor === "end" ? 3 : anchor === "start" ? -3 : 0);
          return (
            <g>
              <rect
                x={0}
                y={barY}
                width={w}
                height={barH}
                rx={4}
                className="bk-ratio-bg"
              />
              {current !== null ? (
                <rect
                  x={0}
                  y={barY}
                  width={sx(current)}
                  height={barH}
                  rx={4}
                  className={
                    over ? "bk-ratio-fill bk-ratio-fill--over" : "bk-ratio-fill"
                  }
                />
              ) : null}
              {average !== null ? (
                <>
                  <line
                    x1={ax}
                    y1={barY - 6}
                    x2={ax}
                    y2={barY + barH + 6}
                    className="bk-ratio-mark"
                  />
                  <text
                    x={labelX}
                    y={barY - 12}
                    textAnchor={anchor}
                    className="bk-ratio-label bk-ratio-label--strong"
                  >
                    {`${countLabel} ${formatPercent(average)}`}
                  </text>
                </>
              ) : null}
              <text
                x={0}
                y={h - 4}
                textAnchor="start"
                className="bk-ratio-label"
              >
                0 %
              </text>
              <text x={w} y={h - 4} textAnchor="end" className="bk-ratio-label">
                100 % of income
              </text>
              <rect
                x={0}
                y={0}
                width={w}
                height={h}
                className="bk-chart-hit"
                {...bind("ratio", { title: "Expense-to-income ratio", rows })}
              />
            </g>
          );
        }}
      </MiniSvg>
      {tooltip}
    </>
  );
}
