"use client";

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import Link from "next/link";

import { getInsights } from "@/actions/insights.actions";
import { BalanceForecastCard } from "@/components/insights/balance-forecast-card";
import { BudgetSplitCard } from "@/components/insights/budget-split-card";
import { ExpenseVolatilityCard } from "@/components/insights/expense-volatility-card";
import { FinancialPulseCard } from "@/components/insights/financial-pulse-card";
import { RecurringExpensesCard } from "@/components/insights/recurring-expenses-card";
import { SafetyNetCard } from "@/components/insights/safety-net-card";
import { WeekendSpendingCard } from "@/components/insights/weekend-spending-card";
import { Callout } from "@/components/shared/callout";
import { EmptyState } from "@/components/shared/empty-state";
import { InsightCard } from "@/components/shared/insight-card";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useSync } from "@/contexts/sync-context";
import type { InsightsData } from "@/lib/stats/insights";

/** Loading skeleton in the page's own grid (spec 7.23, 9.2). */
function InsightsSkeleton(): React.JSX.Element {
  return (
    <div
      className="bk-dash"
      role="status"
      aria-busy="true"
      aria-label="Loading insights"
    >
      <PageHeader title="Insights" />
      <div className="bk-grid">
        <InsightCard
          id="skeleton-projection"
          question="Where is your balance heading?"
          className="bk-span-12"
          loading
        />
      </div>
      <div className="bk-grid">
        <InsightCard
          id="skeleton-split"
          question="How does your income split against the 50/30/20 rule?"
          className="bk-span-12"
          loading
        />
      </div>
      <div className="bk-grid bk-ins-block">
        <InsightCard
          id="skeleton-safety"
          question="How long would your money last without income?"
          className="bk-ins-safety"
          loading
        />
        <InsightCard
          id="skeleton-recurring"
          question="What goes out every month?"
          className="bk-ins-rec"
          loading
          fill
        />
        <InsightCard
          id="skeleton-volatility"
          question="How steady is your spending?"
          className="bk-ins-vol"
          loading
          fill
        />
        <InsightCard
          id="skeleton-weekday"
          question="Do you spend more at weekends?"
          className="bk-ins-week"
          loading
          fill
        />
        <InsightCard
          id="skeleton-pulse"
          question="What did the last 30 days look like?"
          className="bk-ins-pulse"
          loading
          fill
        />
      </div>
    </div>
  );
}

/** Insights page (spec 9.2): seven questions about the person's money. */
export default function InsightsPage(): React.JSX.Element {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { dataVersion } = useSync();

  useEffect(() => {
    let cancelled = false;
    getInsights()
      .then((data) => {
        if (cancelled) return;
        setError(null);
        setInsights(data);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Failed to load insights:", err);
        setError(err instanceof Error ? err.message : "Failed to load data");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, dataVersion]);

  if (!insights && !error) return <InsightsSkeleton />;

  if (!insights) {
    return (
      <div className="bk-dash">
        <PageHeader title="Insights" />
        <Callout
          title="Insights could not be loaded"
          description={error ?? "Something went wrong while loading your data."}
          onRetry={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
          retryLabel="Try again"
        />
      </div>
    );
  }

  if (!insights.hasData) {
    return (
      <div className="bk-dash">
        <PageHeader title="Insights" />
        <EmptyState
          level="page"
          icon={Activity}
          title="No insights yet"
          description="Insights appear once your accounts have transactions. Connect your bank or turn on demo data to see them."
          action={
            <Button asChild>
              <Link href="/settings">Go to settings</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="bk-dash">
      <PageHeader
        title="Insights"
        actions={<p className="bk-ins-pagemeta">{insights.basis.headerText}</p>}
      />

      <div className="bk-grid">
        <BalanceForecastCard
          gate={insights.projection}
          className="bk-span-12"
        />
      </div>

      <div className="bk-grid">
        <BudgetSplitCard gate={insights.budgetSplit} className="bk-span-12" />
      </div>

      <div className="bk-grid bk-ins-block">
        <SafetyNetCard gate={insights.safetyNet} className="bk-ins-safety" />
        <RecurringExpensesCard
          gate={insights.recurring}
          className="bk-ins-rec"
        />
        <ExpenseVolatilityCard
          gate={insights.volatility}
          className="bk-ins-vol"
        />
        <WeekendSpendingCard gate={insights.weekday} className="bk-ins-week" />
        <FinancialPulseCard
          gate={insights.lastThirtyDays}
          className="bk-ins-pulse"
        />
      </div>
    </div>
  );
}
