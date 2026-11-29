"use client";

import { useEffect, useState } from "react";

import { getInsights } from "@/actions/insights.actions";
import { ExpenseVolatilityCard } from "@/components/insights/expense-volatility-card";
import { FinancialPulseCard } from "@/components/insights/financial-pulse-card";
import { RecurringExpensesCard } from "@/components/insights/recurring-expenses-card";
import { WeekendSpendingCard } from "@/components/insights/weekend-spending-card";
import type { InsightsData } from "@/lib/stats/insights";

export default function Preview() {
  const [d, setD] = useState<InsightsData | null>(null);
  useEffect(() => {
    getInsights().then(setD);
  }, []);
  if (!d) return <p>loading</p>;
  return (
    <main className="grid gap-4 p-4 lg:grid-cols-12">
      <div className="flex flex-col lg:col-span-7 lg:row-span-2">
        <RecurringExpensesCard gate={d.recurring} className="flex-1" />
      </div>
      <div className="flex flex-col lg:col-span-5">
        <ExpenseVolatilityCard gate={d.volatility} className="flex-1" />
      </div>
      <div className="flex flex-col lg:col-span-4">
        <WeekendSpendingCard gate={d.weekday} className="flex-1" />
      </div>
      <div className="flex flex-col lg:col-span-8">
        <FinancialPulseCard gate={d.lastThirtyDays} className="flex-1" />
      </div>
    </main>
  );
}
