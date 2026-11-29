"use client";
import { BalanceForecastCard } from "@/components/insights/balance-forecast-card";
import { BudgetSplitCard } from "@/components/insights/budget-split-card";
import { SafetyNetCard } from "@/components/insights/safety-net-card";
import type { InsightInsufficient } from "@/lib/stats/insights";

const g = (title: string, description: string): InsightInsufficient => ({
  status: "insufficient", monthCount: 1, needed: 3, availableFrom: "early February 2027", title, description,
});
export default function P(): React.JSX.Element {
  return (
    <div className="bk-dash">
      <div className="bk-grid">
        <BalanceForecastCard className="bk-span-12" gate={g("Not enough history yet", "The projection needs 3 complete months of income and spending. You have 1 so far, so it appears in early February 2027.")} />
      </div>
      <div className="bk-grid bk-ins-block">
        <SafetyNetCard className="bk-ins-safety" gate={g("Not enough history yet", "The safety net needs 1 complete month of spending. It appears in early February 2027.")} />
      </div>
    </div>
  );
}
