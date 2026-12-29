"use client";

import { useChartTooltip } from "@/components/charts/chart-tooltip";
import { categoryColorVar } from "@/lib/stats/category-colors";
import type { CategoryGroup } from "@/lib/stats/category-groups";
import { formatCurrency, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MoneyFlowBarProps {
  readonly groups: readonly CategoryGroup[];
  readonly income: number;
  readonly spent: number;
  readonly saved: number;
  readonly savingsRate: number | null;
}

/**
 * Phone version of the money flow (spec 8.6): one 16px stacked bar. Income
 * above, segments in group order and category colours, then Spent (left) and
 * Saved (right), then the category list with every amount.
 */
export function MoneyFlowBar({
  groups,
  income,
  spent,
  saved,
  savingsRate,
}: MoneyFlowBarProps): React.JSX.Element {
  const spentShare = income > 0 ? (spent / income) * 100 : null;
  const savedBand = saved > 0 ? saved : 0;
  const { activeKey, bind, tooltip } = useChartTooltip();
  const segment = (key: string): string =>
    cn("bk-flowbar-seg bk-seg-hit", key === activeKey && "is-active");
  return (
    <div className="bk-flowbar-wrap">
      <div className="bk-flowbar-total">
        <span>Income</span>
        <strong>{formatCurrency(income)}</strong>
      </div>
      <div className="bk-flowbar" aria-hidden="true">
        {groups.map((g) => (
          <div
            key={g.key}
            className={segment(g.key)}
            {...bind(g.key, {
              title: g.label,
              rows: [
                {
                  label: "Amount",
                  value: formatCurrency(g.amount),
                  color: categoryColorVar(g.label),
                },
                { label: "Share of spending", value: `${g.percent} %` },
              ],
            })}
            style={{
              flex: `${g.amount} 0 0`,
              background: categoryColorVar(g.label),
            }}
          />
        ))}
        {savedBand > 0 ? (
          <div
            className={segment("saved")}
            {...bind("saved", {
              title: "Saved",
              rows: [
                {
                  label: "Amount",
                  value: formatCurrency(savedBand),
                  color: "var(--bk-primary)",
                },
                ...(savingsRate !== null
                  ? [
                      {
                        label: "Share of income",
                        value: formatPercent(savingsRate),
                      },
                    ]
                  : []),
              ],
            })}
            style={{
              flex: `${savedBand} 0 0`,
              background: "var(--bk-primary)",
            }}
          />
        ) : null}
      </div>
      {tooltip}
      <div className="bk-flowbar-split">
        <div>
          <span className="bk-flowbar-k">Spent</span>
          <span className="bk-flowbar-v">
            {formatCurrency(spent)}
            {spentShare !== null ? ` (${formatPercent(spentShare)})` : ""}
          </span>
        </div>
        {income > 0 ? (
          <div>
            <span className="bk-flowbar-k">Saved</span>
            <span className="bk-flowbar-v bk-flowbar-v--saved">
              {formatCurrency(saved)}
              {savingsRate !== null ? ` (${formatPercent(savingsRate)})` : ""}
            </span>
          </div>
        ) : null}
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
  );
}
