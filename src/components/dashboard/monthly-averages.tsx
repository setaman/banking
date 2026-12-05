"use client";

import { AverageColumns } from "@/components/charts/mini";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { SectionHeading } from "@/components/shared/page-header";
import { splitMoney } from "@/lib/format";
import type { DashboardAverages } from "@/lib/stats/dashboard";
import { cn } from "@/lib/utils";

interface MonthlyAveragesProps {
  averages: DashboardAverages;
}

/**
 * Monthly averages (spec 7.6a): three cards with the complete-months average
 * and the per-month columns. They follow the selected period (complete
 * months inside it, else the latest complete months); the heading names the
 * months averaged.
 */
export function MonthlyAverages({
  averages,
}: MonthlyAveragesProps): React.JSX.Element {
  // Always names the months used. "range": the complete months inside the
  // selected period; "recent": the latest complete months before its end.
  const named =
    averages.basis === "range"
      ? `${averages.spanLabel} average`
      : `Last ${averages.months.length} complete ${averages.months.length === 1 ? "month" : "months"}: ${averages.spanLabel}`;
  const meta = averages.months.length
    ? `${named}${averages.currentLabel ? `, ${averages.currentLabel}` : ""}`
    : undefined;

  const cards = [
    {
      key: "income",
      series: "income",
      label: "Avg monthly income",
      value: averages.income,
      tone: "income",
    },
    {
      key: "expenses",
      series: "expenses",
      label: "Avg monthly spending",
      value: averages.expenses,
      tone: undefined,
    },
    {
      key: "net",
      series: "net",
      label: "Avg monthly net",
      value: averages.net,
      tone: averages.net >= 0 ? "net" : undefined,
    },
  ] as const;

  return (
    <section aria-labelledby="dash-averages-title">
      <SectionHeading
        id="dash-averages-title"
        title="Monthly averages"
        as="h3"
        meta={meta}
      />
      {averages.months.length === 0 ? (
        <div className="bk-grid">
          <Panel className="bk-span-12">
            <EmptyState
              level="panel"
              title="No complete month yet"
              description="Averages use complete months only. They appear once a full month of transactions is available."
            />
          </Panel>
        </div>
      ) : (
        <div className="bk-grid">
          {cards.map((card) => {
            const { integer, fraction } = splitMoney(card.value);
            return (
              <Panel key={card.key} as="div" className="bk-span-4 bk-avg">
                <div className="bk-avg-label">{card.label}</div>
                <div
                  className={cn(
                    "bk-avg-value",
                    card.tone === "income" && "bk-avg-value--income",
                    card.tone === "net" && "bk-avg-value--net"
                  )}
                >
                  {integer}
                  <span className="bk-frac">{fraction}</span>
                </div>
                <AverageColumns
                  columns={averages.columns}
                  series={card.series}
                  average={card.value}
                />
              </Panel>
            );
          })}
        </div>
      )}
    </section>
  );
}
