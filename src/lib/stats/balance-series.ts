/**
 * Month-end balance series (DESIGN-SYSTEM §7.4, §8.6).
 *
 * Balances are worked backwards from the current balance of each account:
 * the balance at the end of a month is the current balance minus every
 * booking dated after that month end. Internal transfers are NOT excluded
 * here, because they move money between accounts and change per-account
 * balances (they cancel out in the total).
 *
 * Pure: no database access. All dates are ISO `YYYY-MM-DD` strings.
 */

import type { UnifiedTransaction } from "@/lib/banking/types";
import { monthEnd, monthShortName } from "./complete-months";

export interface AccountBalanceInput {
  id: string;
  /** Current balance in EUR. */
  balance: number;
}

export interface MonthEndBalance {
  /** `YYYY-MM`. */
  month: string;
  /** "Jun". */
  label: string;
  /** The date the balance is measured at (month end, or today for the current month). */
  date: string;
  /** Sum over all given accounts. */
  total: number;
  /** Balance per account id. */
  byAccount: Record<string, number>;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface BalanceAt {
  /** The date the balance is measured at (end of that day). */
  date: string;
  /** Sum over all given accounts. */
  total: number;
  /** Balance per account id. */
  byAccount: Record<string, number>;
}

/**
 * Balance of every account (and the total) at the end of each given date:
 * the current balance minus every booking dated after that date.
 *
 * @param dates - ISO dates, not later than today.
 * @param accounts - Accounts with their current balance (only these count).
 * @param transactions - Full history including internal transfers.
 */
export function buildBalancesAtDates(
  dates: readonly string[],
  accounts: readonly AccountBalanceInput[],
  transactions: readonly UnifiedTransaction[]
): BalanceAt[] {
  const ids = new Set(accounts.map((a) => a.id));
  const txs = transactions.filter((t) => ids.has(t.accountId));

  return dates.map((date) => {
    const byAccount: Record<string, number> = {};
    let total = 0;
    for (const account of accounts) {
      let later = 0;
      for (const tx of txs) {
        if (tx.accountId === account.id && tx.bookingDate > date) {
          later += tx.amount;
        }
      }
      const value = round2(account.balance - later);
      byAccount[account.id] = value;
      total += value;
    }
    return { date, total: round2(total), byAccount };
  });
}

/**
 * Balance of every account (and the total) at the end of each given month.
 *
 * @param months - Chronological `YYYY-MM` keys.
 * @param accounts - Accounts with their current balance (only these count).
 * @param transactions - Full history including internal transfers.
 * @param today - ISO date; a month ending on or after it uses the current balance.
 */
export function buildMonthEndBalances(
  months: readonly string[],
  accounts: readonly AccountBalanceInput[],
  transactions: readonly UnifiedTransaction[],
  today: string
): MonthEndBalance[] {
  const at = buildBalancesAtDates(
    months.map((month) => {
      const end = monthEnd(month);
      return end >= today ? today : end;
    }),
    accounts,
    transactions
  );
  return months.map((month, i) => ({
    month,
    label: monthShortName(month),
    ...at[i],
  }));
}
