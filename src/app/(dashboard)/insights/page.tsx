"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "motion/react";
import { Activity } from "lucide-react";
import { parseISO, getDay } from "date-fns";

import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTransactions } from "@/actions/transactions.actions";
import { getTotalBalance } from "@/actions/accounts.actions";
import {
  calculateEmergencyFund,
  calculateExpenseVolatility,
  calculateBalancePrediction,
  calculateMonthlyCashFlow,
  calculateBudgetSplit,
  type EmergencyFund,
  type ExpenseVolatility,
  type BudgetSplitResult,
} from "@/lib/stats/calculations";
import {
  detectRecurring,
  type RecurringTransactionGroup,
} from "@/lib/stats/categories";
import { BudgetSplitStrip } from "@/components/dashboard/budget-split-strip";
import { BalanceForecastCard } from "@/components/insights/balance-forecast-card";
import { ExpenseVolatilityCard } from "@/components/insights/expense-volatility-card";
import {
  FinancialPulseCard,
  type DailySpendingPoint,
} from "@/components/insights/financial-pulse-card";
import { RecurringExpensesCard } from "@/components/insights/recurring-expenses-card";
import { SafetyNetCard } from "@/components/insights/safety-net-card";
import {
  WeekendSpendingCard,
  type WeekendVsWeekdayData,
} from "@/components/insights/weekend-spending-card";
import type { UnifiedTransaction } from "@/lib/banking/types";

export default function InsightsPage() {
  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [txData, balanceData] = await Promise.all([
          getTransactions(undefined, { excludeInternal: true }),
          getTotalBalance(),
        ]);
        setTransactions(txData);
        setBalance(balanceData);
      } catch (err) {
        console.error("Failed to load insights data:", err);
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Calculate weekend vs weekday spending
  const weekendVsWeekday = useMemo((): WeekendVsWeekdayData => {
    const expenses = transactions.filter((tx) => tx.amount < 0);
    let weekdayTotal = 0;
    let weekendTotal = 0;
    const weekdayDays = new Set<string>();
    const weekendDays = new Set<string>();

    expenses.forEach((tx) => {
      const date = parseISO(tx.bookingDate);
      const dayOfWeek = getDay(date);
      const absAmount = Math.abs(tx.amount);

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        // Sunday or Saturday
        weekendTotal += absAmount;
        weekendDays.add(tx.bookingDate);
      } else {
        weekdayTotal += absAmount;
        weekdayDays.add(tx.bookingDate);
      }
    });

    return {
      weekdayTotal,
      weekendTotal,
      weekdayDays: weekdayDays.size,
      weekendDays: weekendDays.size,
      weekdayAvg: weekdayDays.size > 0 ? weekdayTotal / weekdayDays.size : 0,
      weekendAvg: weekendDays.size > 0 ? weekendTotal / weekendDays.size : 0,
    };
  }, [transactions]);

  // Calculate emergency fund
  const emergencyFund = useMemo(
    (): EmergencyFund => calculateEmergencyFund(balance, transactions),
    [balance, transactions]
  );

  // Detect recurring expenses
  const recurringExpenses = useMemo(
    (): RecurringTransactionGroup[] => detectRecurring(transactions),
    [transactions]
  );

  // Calculate expense volatility
  const expenseVolatility = useMemo(
    (): ExpenseVolatility => calculateExpenseVolatility(transactions),
    [transactions]
  );

  // Balance prediction — client-side, uses full transaction history + current balance
  // Explicitly request 10-year horizon (function default is 5).
  const balancePrediction = useMemo(
    () =>
      calculateBalancePrediction({
        totalBalance: balance,
        monthlyCashFlow: calculateMonthlyCashFlow(transactions),
        years: 10,
      }),
    [balance, transactions]
  );

  // Budget split — Wants vs. Needs (50/30/20 framework)
  const budgetSplit = useMemo(
    (): BudgetSplitResult => calculateBudgetSplit(transactions),
    [transactions]
  );

  // Calculate daily spending with income markers
  const dailySpending = useMemo((): DailySpendingPoint[] => {
    const dailyMap = new Map<
      string,
      { expenses: number; income: number; net: number }
    >();

    transactions.forEach((tx) => {
      if (!dailyMap.has(tx.bookingDate)) {
        dailyMap.set(tx.bookingDate, { expenses: 0, income: 0, net: 0 });
      }
      const day = dailyMap.get(tx.bookingDate)!;
      if (tx.amount < 0) {
        day.expenses += Math.abs(tx.amount);
      } else {
        day.income += tx.amount;
      }
      day.net += tx.amount;
    });

    return Array.from(dailyMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [transactions]);

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Card className="border-rose-500/20">
          <CardContent className="flex items-center justify-center p-12">
            <div className="text-center">
              <p className="text-lg font-semibold text-rose-400">
                Failed to load insights
              </p>
              <p className="text-muted-foreground mt-2 text-sm">{error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasData = transactions.length > 0;

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-glow text-4xl font-bold tracking-tight">
          <span className="from-foreground to-foreground/50 bg-gradient-to-r bg-clip-text text-transparent">
            Behavioral Insights
          </span>
        </h1>
        <p className="text-muted-foreground">
          Advanced analytics on your spending patterns and financial health
        </p>
      </div>

      {!hasData ? (
        <Card className="border-primary/10">
          <CardContent className="flex items-center justify-center p-12">
            <div className="text-center">
              <Activity className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
              <p className="text-muted-foreground text-lg">
                No transaction data available
              </p>
              <p className="text-muted-foreground mt-2 text-sm">
                Sync your accounts to see behavioral insights
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {/* ── Balance Forecast (flagship forward-looking section) ── */}
          <div>
            <BalanceForecastCard
              balancePrediction={balancePrediction}
              balance={balance}
            />
          </div>

          {/* ── Budget Allocation (full-width, below forecast) ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
          >
            <BudgetSplitStrip result={budgetSplit} />
          </motion.div>

          {/* ── Existing analytics grid ── */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Weekend vs Weekday Spending */}
            <WeekendSpendingCard weekendVsWeekday={weekendVsWeekday} />

            {/* Safety Net Gauge */}
            <SafetyNetCard emergencyFund={emergencyFund} />

            {/* Recurring Expenses List */}
            <RecurringExpensesCard recurringExpenses={recurringExpenses} />

            {/* Expense Volatility Chart */}
            <ExpenseVolatilityCard
              transactions={transactions}
              expenseVolatility={expenseVolatility}
            />

            {/* Financial Pulse (Full Width) */}
            <FinancialPulseCard dailySpending={dailySpending} />
          </div>
        </div>
      )}
    </div>
  );
}
