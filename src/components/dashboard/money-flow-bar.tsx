import { categoryColorVar } from "@/lib/stats/category-colors";
import type { CategoryGroup } from "@/lib/stats/category-groups";
import { formatCurrency, formatPercent } from "@/lib/format";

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
 * Saved (right). Category amounts are read from the legend below the card.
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
            className="bk-flowbar-seg"
            title={`${g.label} ${formatCurrency(g.amount)}`}
            style={{
              flex: `${g.amount} 0 0`,
              background: categoryColorVar(g.label),
            }}
          />
        ))}
        {savedBand > 0 ? (
          <div
            className="bk-flowbar-seg"
            title={`Saved ${formatCurrency(savedBand)}`}
            style={{
              flex: `${savedBand} 0 0`,
              background: "var(--bk-primary)",
            }}
          />
        ) : null}
      </div>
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
      <div className="bk-flowbar-note">
        Segment colours match the category list below.
      </div>
    </div>
  );
}
