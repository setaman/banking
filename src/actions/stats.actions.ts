"use server";

import {
  getTransactions,
  type TransactionFilters,
} from "./transactions.actions";
import { getAccountsWithBalances } from "./accounts.actions";
import {
  buildDashboardData,
  type DashboardAccount,
  type DashboardAverages,
  type DashboardChanges,
  type DashboardHero,
  type SparkMonth,
} from "@/lib/stats/dashboard";
import type { MonthEndBalance } from "@/lib/stats/balance-series";
import type {
  BucketBalance,
  ChartBucket,
  ChartGranularity,
} from "@/lib/stats/chart-buckets";
import type { CategoryGroups } from "@/lib/stats/category-groups";

/** Everything the dashboard page shows, for one period and account filter. */
export interface DashboardStats {
  /** Income of the selected period (internal transfers excluded). */
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  /** Percent of income spent; 0 without income. */
  expenseToIncomeRatio: number;
  /** Percent of income saved; 0 without income. */
  savingsRate: number;
  /** Six months ending with the selected period's last month. */
  sparkMonths: SparkMonth[];
  /** Complete-months averages (spec 5.5). */
  averages: DashboardAverages;
  /** Change indicators for the five stat tiles. */
  changes: DashboardChanges;
  /** Balance today; does not follow the selected period. */
  hero: DashboardHero;
  /** Month-end balances up to the selected period's last month. */
  balanceMonthEnds: MonthEndBalance[];
  /** Buckets covering exactly the selected period (day, week or month by length). */
  chartBuckets: ChartBucket[];
  /** End-of-bucket balances for `chartBuckets`. */
  chartBalances: BucketBalance[];
  /** Bucket size of both bottom charts; `null` without buckets. */
  chartGranularity: ChartGranularity | null;
  /** Active accounts with current balance. */
  accounts: DashboardAccount[];
  /** Shared category grouping of the selected period's spending. */
  categoryGroups: CategoryGroups;
  /** Transactions in the selected period (internal transfers excluded). */
  transactionCount: number;
  /** "1 Nov 2026 to 28 Nov 2026". */
  periodLabel: string;
  /** ISO date the period covers to (clamped to today). */
  periodTo: string;
}

export async function getDashboardStats(
  filters?: TransactionFilters & { rolling?: boolean }
): Promise<DashboardStats> {
  const [allTransactions, accounts] = await Promise.all([
    // Full history (once): month windows, averages and balance series.
    getTransactions(),
    getAccountsWithBalances(),
  ]);

  const built = buildDashboardData({
    transactions: allTransactions,
    accounts,
    startDate: filters?.startDate,
    endDate: filters?.endDate,
    accountId: filters?.accountId,
    rolling: filters?.rolling,
  });

  const { income, expenses } = built.periodStats;

  return {
    totalIncome: income,
    totalExpenses: expenses,
    netCashFlow: built.periodStats.net,
    expenseToIncomeRatio: built.periodStats.expenseToIncome ?? 0,
    savingsRate: built.periodStats.savingsRate ?? 0,
    sparkMonths: built.sparkMonths,
    averages: built.averages,
    changes: built.changes,
    hero: built.hero,
    balanceMonthEnds: built.balanceMonthEnds,
    chartBuckets: built.chartBuckets,
    chartBalances: built.chartBalances,
    chartGranularity: built.chartGranularity,
    accounts,
    categoryGroups: built.categoryGroups,
    transactionCount: built.transactionCount,
    periodLabel: built.periodLabel,
    periodTo: built.periodTo,
  };
}
