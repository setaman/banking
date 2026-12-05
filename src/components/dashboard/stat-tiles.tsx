"use client";

import { Panel } from "@/components/shared/panel";
import { Delta } from "@/components/shared/delta";
import { RateColumns, RatioBar, Sparkline } from "@/components/charts/mini";
import { formatPercent, splitMoney } from "@/lib/format";
import type {
  DashboardAverages,
  DashboardChanges,
  SparkMonth,
} from "@/lib/stats/dashboard";
import { cn } from "@/lib/utils";

interface StatTilesProps {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  /** Percent of income saved in the selected period. */
  savingsRate: number;
  /** Percent of income spent in the selected period. */
  expenseToIncomeRatio: number;
  sparkMonths: readonly SparkMonth[];
  changes: DashboardChanges;
  averages: Pick<DashboardAverages, "expenseToIncomeAvg" | "countLabel">;
}

interface StatProps {
  label: string;
  /** Pre-split figure: `main` plus the de-emphasised `frac`. */
  main: string;
  frac?: string;
  tone?: "income" | "net";
  delta: React.ReactNode;
  visual: React.ReactNode;
}

function Stat({
  label,
  main,
  frac,
  tone,
  delta,
  visual,
}: StatProps): React.JSX.Element {
  return (
    <Panel as="div" className="bk-stat">
      <div className="bk-stat-label">{label}</div>
      <div
        className={cn(
          "bk-stat-value",
          tone === "income" && "bk-stat-value--income",
          tone === "net" && "bk-stat-value--net"
        )}
      >
        {main}
        {frac ? <span className="bk-frac">{frac}</span> : null}
      </div>
      {delta}
      <div className="bk-stat-visual">{visual}</div>
    </Panel>
  );
}

/**
 * The five stat tiles (spec 7.5): income, expenses, net cash flow, savings
 * rate and expense-to-income. Values come from the selected period; the
 * graphics always show the six months ending with the period's last month.
 */
export function StatTiles({
  totalIncome,
  totalExpenses,
  netCashFlow,
  savingsRate,
  expenseToIncomeRatio,
  sparkMonths,
  changes,
  averages,
}: StatTilesProps): React.JSX.Element {
  const hasIncome = totalIncome > 0;
  const income = splitMoney(totalIncome, { sign: true });
  const expenses = splitMoney(-totalExpenses);
  const net = splitMoney(netCashFlow, { sign: true });
  const rate = formatPercent(savingsRate).replace(/ %$/, "");
  const ratio = formatPercent(expenseToIncomeRatio).replace(/ %$/, "");

  return (
    <div className="bk-stats-row">
      <Stat
        label="Income"
        main={income.integer}
        frac={income.fraction}
        tone="income"
        delta={<Delta change={changes.income} />}
        visual={<Sparkline months={sparkMonths} series="income" />}
      />
      <Stat
        label="Expenses"
        main={expenses.integer}
        frac={expenses.fraction}
        delta={<Delta change={changes.expenses} />}
        visual={<Sparkline months={sparkMonths} series="expenses" />}
      />
      <Stat
        label="Net cash flow"
        main={net.integer}
        frac={net.fraction}
        tone={netCashFlow >= 0 ? "net" : undefined}
        delta={<Delta change={changes.net} />}
        visual={<Sparkline months={sparkMonths} series="net" />}
      />
      <Stat
        label="Savings rate"
        main={hasIncome ? rate : "---"}
        frac={hasIncome ? " %" : undefined}
        tone={hasIncome && savingsRate >= 0 ? "net" : undefined}
        delta={<Delta change={hasIncome ? changes.savingsRate : null} />}
        visual={<RateColumns months={sparkMonths} />}
      />
      <Stat
        label="Expense-to-income"
        main={hasIncome ? ratio : "---"}
        frac={hasIncome ? " %" : undefined}
        delta={<Delta change={hasIncome ? changes.expenseToIncome : null} />}
        visual={
          <RatioBar
            current={hasIncome ? expenseToIncomeRatio : null}
            average={averages.expenseToIncomeAvg}
            countLabel={averages.countLabel}
          />
        }
      />
    </div>
  );
}
