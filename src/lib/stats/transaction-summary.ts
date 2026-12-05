/**
 * Transaction summary for the Transactions page summary strip.
 *
 * Pure, synchronous aggregation over the currently visible (filtered)
 * transactions. Income/expense semantics deliberately mirror
 * `getDashboardStats` in `src/actions/stats.actions.ts` so the strip agrees
 * with the dashboard KPIs:
 *
 * - Internal transfers (detected by the shared `isInternalTransfer` helper in
 *   `src/lib/banking/internal-transfer.ts`: `category === "internal-transfer"`
 *   or the sync flag `raw.__internalTransfer`) are excluded, exactly like the
 *   dashboard's `excludeInternal` option.
 * - Income = sum of `amount` for `direction === "credit"`.
 * - Expenses = sum of `Math.abs(amount)` for `direction === "debit"`
 *   (reported as a positive number).
 * - Net cash flow = income - expenses.
 * - Largest single expense (PRD §5.3 K11) reuses `findLargestExpense`.
 */

import { isInternalTransfer } from "@/lib/banking/internal-transfer";
import type { UnifiedTransaction } from "@/lib/banking/types";
import { findLargestExpense } from "@/lib/stats/calculations";
import { categorizeTransaction } from "@/lib/stats/categories";
import {
  groupCategories,
  spendByCategory,
  type CategoryGroups,
} from "@/lib/stats/category-groups";

/** Details of the single largest expense within a summary. */
export interface LargestExpenseSummary {
  /** Transaction description. */
  readonly description: string;
  /** Counterparty name (may be an empty string). */
  readonly counterparty: string;
  /** Absolute (positive) expense amount in EUR. */
  readonly amount: number;
  /** Booking date (ISO 8601, YYYY-MM-DD). */
  readonly date: string;
}

/** Aggregated figures for a list of transactions. */
export interface TransactionSummary {
  /** Sum of credit amounts, excluding internal transfers. */
  readonly totalIncome: number;
  /** Sum of absolute debit amounts (positive), excluding internal transfers. */
  readonly totalExpenses: number;
  /** `totalIncome - totalExpenses`. */
  readonly netCashFlow: number;
  /** Largest single expense, or `null` when there are no expenses. */
  readonly largestExpense: LargestExpenseSummary | null;
  /** Number of transactions passed in (including internal transfers). */
  readonly transactionCount: number;
  /** Number of credit transactions, excluding internal transfers. */
  readonly incomeCount: number;
  /** Number of debit transactions, excluding internal transfers. */
  readonly expenseCount: number;
  /** Earliest booking date (YYYY-MM-DD) in the set, or `null` when empty. */
  readonly firstDate: string | null;
  /** Latest booking date (YYYY-MM-DD) in the set, or `null` when empty. */
  readonly lastDate: string | null;
  /** `netCashFlow / totalIncome`, or `null` without income. */
  readonly netShareOfIncome: number | null;
  /** Spending by category in the shared §8.6a groups. */
  readonly categoryGroups: CategoryGroups;
  /** Booking count per category over all rows (for the filter popover). */
  readonly bookingCountsByCategory: Readonly<Record<string, number>>;
  /** Booking count per account id over all rows (for the filter popover). */
  readonly bookingCountsByAccount: Readonly<Record<string, number>>;
}

/**
 * Computes income, expense, net cash flow and largest-expense figures for the
 * given transactions in a single pass.
 *
 * @param transactions - The currently filtered/visible transactions.
 * @returns The aggregated {@link TransactionSummary}.
 */
export function computeTransactionSummary(
  transactions: readonly UnifiedTransaction[]
): TransactionSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let firstDate: string | null = null;
  let lastDate: string | null = null;
  const bookingCountsByCategory: Record<string, number> = {};
  const bookingCountsByAccount: Record<string, number> = {};
  const debits: UnifiedTransaction[] = [];

  for (const tx of transactions) {
    // Counts and date span cover all rows, including internal transfers.
    const category: string = tx.category ?? categorizeTransaction(tx);
    bookingCountsByCategory[category] =
      (bookingCountsByCategory[category] ?? 0) + 1;
    bookingCountsByAccount[tx.accountId] =
      (bookingCountsByAccount[tx.accountId] ?? 0) + 1;
    const day = tx.bookingDate;
    if (day) {
      if (firstDate === null || day < firstDate) firstDate = day;
      if (lastDate === null || day > lastDate) lastDate = day;
    }

    if (isInternalTransfer(tx)) continue;

    if (tx.direction === "credit") {
      totalIncome += tx.amount;
      incomeCount++;
    } else if (tx.direction === "debit") {
      totalExpenses += Math.abs(tx.amount);
      expenseCount++;
      debits.push(tx);
    }
  }

  const { transaction } = findLargestExpense(debits);

  return {
    totalIncome,
    totalExpenses,
    netCashFlow: totalIncome - totalExpenses,
    largestExpense: transaction
      ? {
          description: transaction.description,
          counterparty: transaction.counterparty,
          amount: Math.abs(transaction.amount),
          date: transaction.bookingDate,
        }
      : null,
    transactionCount: transactions.length,
    incomeCount,
    expenseCount,
    firstDate,
    lastDate,
    netShareOfIncome:
      totalIncome > 0 ? (totalIncome - totalExpenses) / totalIncome : null,
    categoryGroups: groupCategories(spendByCategory(transactions)),
    bookingCountsByCategory,
    bookingCountsByAccount,
  };
}
