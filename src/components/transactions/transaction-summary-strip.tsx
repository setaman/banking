"use client";

import { CategoryBar } from "@/components/shared/category-bar";
import { Money, type MoneyTone } from "@/components/shared/money";
import { Panel } from "@/components/shared/panel";
import { formatDate, formatDayMonth } from "@/lib/format";
import type { CategoryGroup } from "@/lib/stats/category-groups";
import type { TransactionSummary } from "@/lib/stats/transaction-summary";

/** Props for {@link TransactionSummaryStrip}. */
export interface TransactionSummaryStripProps {
  /** Aggregated figures for the whole filtered set (all pages). */
  summary: TransactionSummary;
  /** Categories currently in the filter (drives the pressed legend item). */
  selectedCategories: readonly string[];
  /** Replaces the `categories` filter; an empty list clears it. */
  onSelectCategories: (categories: string[]) => void;
}

const NUMBER = new Intl.NumberFormat("de-DE");
const PERCENT = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function bookings(n: number): string {
  return `${NUMBER.format(n)} ${n === 1 ? "booking" : "bookings"}`;
}

/** "28 May to 28 Nov 2026"; the year is written once when both ends share it. */
function formatSpan(from: string, to: string): string {
  if (from === to) return formatDate(from);
  return from.slice(0, 4) === to.slice(0, 4)
    ? `${formatDayMonth(from)} to ${formatDate(to)}`
    : `${formatDate(from)} to ${formatDate(to)}`;
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

interface CellProps {
  label: string;
  value: number | null;
  tone?: MoneyTone;
  note: string;
  noteTitle?: string;
}

/** One summary figure: a `dl` pair with label, value and one note line. */
function Cell({
  label,
  value,
  tone = "default",
  note,
  noteTitle,
}: CellProps): React.JSX.Element {
  return (
    <div className="bk-summary-cell">
      <dt className="bk-summary-label">{label}</dt>
      <dd className="bk-summary-value">
        {value === null ? (
          <span className="bk-money--muted">–</span>
        ) : value === 0 ? (
          <Money value={0} frac tone="muted" />
        ) : (
          <Money value={value} format="signed" frac tone={tone} />
        )}
      </dd>
      <dd className="bk-summary-note" title={noteTitle ?? note}>
        {note}
      </dd>
    </div>
  );
}

/**
 * Summary strip (spec 7.30): income, expenses, net cash flow and largest
 * expense of the whole filtered set, then the interactive spending-by-category
 * bar (spec 7.31). Renders nothing when there are no transactions.
 */
export function TransactionSummaryStrip({
  summary,
  selectedCategories,
  onSelectCategories,
}: TransactionSummaryStripProps): React.JSX.Element | null {
  if (summary.transactionCount === 0) return null;

  const {
    totalIncome,
    totalExpenses,
    netCashFlow,
    largestExpense,
    incomeCount,
    expenseCount,
    firstDate,
    lastDate,
    netShareOfIncome,
    categoryGroups,
  } = summary;

  const selected = categoryGroups.groups.find((g) =>
    sameSet(g.members, selectedCategories)
  );
  const largestWho = largestExpense
    ? largestExpense.counterparty || largestExpense.description
    : "";

  const handleSelect = (group: CategoryGroup | null): void =>
    onSelectCategories(group ? [...group.members] : []);

  return (
    <Panel
      id="tx-summary"
      className="bk-summary"
      title="Summary"
      meta={firstDate && lastDate ? formatSpan(firstDate, lastDate) : undefined}
    >
      <dl className="bk-summary-grid">
        <Cell
          label="Income"
          value={totalIncome}
          tone="income"
          note={incomeCount > 0 ? bookings(incomeCount) : "No income"}
        />
        <Cell
          label="Expenses"
          value={-totalExpenses}
          note={expenseCount > 0 ? bookings(expenseCount) : "No expenses"}
        />
        <Cell
          label="Net cash flow"
          value={netCashFlow}
          tone={netCashFlow > 0 ? "net" : "default"}
          note={
            netShareOfIncome !== null
              ? `${PERCENT.format(netShareOfIncome * 100)} % of income`
              : "Expenses only in this selection"
          }
        />
        <Cell
          label="Largest expense"
          value={largestExpense ? -largestExpense.amount : null}
          note={
            largestExpense
              ? `${largestWho}, ${formatDate(largestExpense.date)}`
              : "No expenses"
          }
          noteTitle={
            largestExpense
              ? `${largestExpense.description} (${largestExpense.counterparty}), ${formatDate(largestExpense.date)}`
              : undefined
          }
        />
      </dl>
      <CategoryBar
        className="bk-summary-cats"
        groups={categoryGroups.groups}
        title="Spending by category"
        hint={
          selected
            ? "Select it again to show all categories"
            : "Select a category to show only its bookings"
        }
        selectedKey={selected?.key ?? null}
        onSelect={handleSelect}
      />
    </Panel>
  );
}
