"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { LayoutDashboard } from "lucide-react";
import Link from "next/link";

import { getAccounts } from "@/actions/accounts.actions";
import { getDashboardStats } from "@/actions/stats.actions";
import type { DashboardStats } from "@/actions/stats.actions";
import { getTransactions } from "@/actions/transactions.actions";
import { AccountsTile } from "@/components/dashboard/accounts-tile";
import { BalanceHistoryCard } from "@/components/dashboard/balance-history-chart";
import {
  AccountFilter,
  DateRangePicker,
  formatPeriodHeading,
} from "@/components/dashboard/date-range-picker";
import { HeroTile } from "@/components/dashboard/hero-tile";
import { IncomeExpensesCard } from "@/components/dashboard/income-expenses-chart";
import { MoneyFlowCard } from "@/components/dashboard/money-flow-card";
import { MonthlyAverages } from "@/components/dashboard/monthly-averages";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { Callout } from "@/components/shared/callout";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSync } from "@/contexts/sync-context";
import { useDateRange, type DateRangePreset } from "@/hooks/use-date-range";
import type { UnifiedAccount } from "@/lib/banking/types";

/** Presets that compare with the preceding range of the same length. */
const ROLLING_PRESETS: readonly DateRangePreset[] = [
  "last7days",
  "last30days",
  "last3months",
  "last6months",
  "last12months",
];

/** Page skeleton shown before the first data arrives (spec 7.23). */
function DashboardSkeleton(): React.JSX.Element {
  return (
    <div
      className="bk-dash"
      aria-busy="true"
      aria-label="Loading dashboard"
      role="status"
    >
      <PageHeader title="Dashboard" />
      <div className="bk-grid">
        <Skeleton className="bk-span-8 bk-md-span-12 h-48 rounded-lg" />
        <Skeleton className="bk-span-4 bk-md-span-12 h-48" />
      </div>
      <div className="bk-stats-row">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="bk-stat h-48" />
        ))}
      </div>
      <div className="bk-grid">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="bk-span-4 h-40" />
        ))}
      </div>
      <div className="bk-grid">
        <Skeleton className="bk-span-12 h-80" />
      </div>
      <div className="bk-grid">
        <Skeleton className="bk-span-7 h-80" />
        <Skeleton className="bk-span-5 h-80" />
      </div>
    </div>
  );
}

/** Dashboard page (spec 9.1, 9.1a). Data comes from `getDashboardStats`. */
export default function Home(): React.JSX.Element {
  const {
    range,
    preset,
    navigationUnit,
    setPreset,
    setCustomRange,
    navigateRange,
    canNavigateForward,
    canNavigateBack,
  } = useDateRange("thisMonth");

  const [accounts, setAccounts] = useState<UnifiedAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const { dataVersion } = useSync();
  // The range "All time" turned into, and the data version it was read from.
  const allTimeSpanRef = useRef<{ key: string; version: number } | null>(null);

  const startDate = format(range.from, "yyyy-MM-dd");
  const endDate = format(range.to, "yyyy-MM-dd");

  useEffect(() => {
    let cancelled = false;
    async function fetchAccounts(): Promise<void> {
      try {
        const next = await getAccounts();
        if (!cancelled) setAccounts(next);
      } catch (err) {
        // Not critical: the account menu then lists only "All accounts".
        console.error("Failed to fetch accounts:", err);
      }
    }
    void fetchAccounts();
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  const fetchData = useCallback(async (): Promise<void> => {
    // Race guard: a newer request makes this one's result stale.
    const seq = ++requestSeqRef.current;
    try {
      setLoading(true);
      setError(null);

      // A sync can add bookings outside the adopted span: read it again.
      const span = allTimeSpanRef.current;
      const isAllTime =
        preset === "allTime" ||
        (span?.key === `${startDate}|${endDate}` &&
          span.version !== dataVersion);
      const filters = {
        ...(isAllTime ? {} : { startDate, endDate }),
        ...(selectedAccountId !== "all" && { accountId: selectedAccountId }),
      };

      const statsData = await getDashboardStats({
        ...filters,
        rolling: ROLLING_PRESETS.includes(preset),
      });
      if (seq !== requestSeqRef.current) return;

      // "All time" adopts the real data span so the navigator can label it.
      if (isAllTime && statsData.transactionCount > 0) {
        const txs = await getTransactions(filters, { excludeInternal: true });
        if (seq !== requestSeqRef.current) return;
        const times = txs
          .map((t) => new Date(t.bookingDate).getTime())
          .filter((n) => !Number.isNaN(n));
        if (times.length > 0) {
          const from = new Date(Math.min(...times));
          const to = new Date(Math.max(...times));
          allTimeSpanRef.current = {
            key: `${format(from, "yyyy-MM-dd")}|${format(to, "yyyy-MM-dd")}`,
            version: dataVersion,
          };
          setCustomRange({ from, to }, false);
        }
      }

      setStats(statsData);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      console.error("Failed to load dashboard:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [
    preset,
    startDate,
    endDate,
    selectedAccountId,
    setCustomRange,
    dataVersion,
  ]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    void fetchData();
  }, [fetchData]);

  if (!stats && !error) return <DashboardSkeleton />;

  // The period's name is the heading and the button that opens the picker.
  const heading = formatPeriodHeading(
    range,
    preset,
    stats ? parseISO(stats.periodTo) : range.to
  );
  const periodNavigator = (
    <DateRangePicker
      range={range}
      preset={preset}
      navigationUnit={navigationUnit}
      onPresetChange={setPreset}
      onCustomRangeChange={setCustomRange}
      onNavigate={navigateRange}
      canNavigateForward={canNavigateForward}
      canNavigateBack={canNavigateBack}
      activeLabel={heading.name}
      headingId="dash-period-title"
    />
  );
  const header = (
    <PageHeader
      title="Dashboard"
      actions={
        <AccountFilter
          accounts={accounts}
          value={selectedAccountId}
          onValueChange={setSelectedAccountId}
        />
      }
    />
  );

  if (!stats) {
    return (
      <div className="bk-dash">
        {header}
        <div className="bk-period-head">{periodNavigator}</div>
        <Callout
          title="The dashboard could not be loaded"
          description={error ?? "Something went wrong while loading your data."}
          onRetry={() => void fetchData()}
          retryLabel="Try again"
        />
      </div>
    );
  }

  const noAccounts = stats.accounts.length === 0;
  const empty = stats.transactionCount === 0;
  const saved = stats.netCashFlow;
  const savingsRate = stats.totalIncome > 0 ? stats.savingsRate : null;
  const spanText = stats.periodLabel.includes(" to ")
    ? `from ${stats.periodLabel}`
    : `on ${stats.periodLabel}`;

  return (
    <div className="bk-dash">
      {header}
      {error ? (
        <div className="mb-4">
          <Callout
            title="The dashboard could not be refreshed"
            description={error}
            onRetry={() => void fetchData()}
            retryLabel="Try again"
          />
        </div>
      ) : null}

      <div className="bk-dash-body" data-stale={loading}>
        {noAccounts && empty ? (
          <EmptyState
            level="page"
            icon={LayoutDashboard}
            title="No accounts connected yet"
            description="Connect your bank in Settings, or turn on demo data, to see your balance and spending here."
            action={
              <Button asChild>
                <Link href="/settings">Open settings</Link>
              </Button>
            }
          />
        ) : empty ? (
          <>
            <div className="bk-grid">
              <HeroTile hero={stats.hero} />
              <AccountsTile accounts={stats.accounts} />
            </div>
            <div className="bk-period-head">{periodNavigator}</div>
            <EmptyState
              level="page"
              icon={LayoutDashboard}
              title="No transactions in this period"
              description={
                selectedAccountId !== "all"
                  ? "This account has no transactions in the selected period. Try another period or account."
                  : "Try another period, or sync your accounts."
              }
              action={
                preset !== "allTime" ? (
                  <Button
                    variant="secondary"
                    onClick={() => setPreset("allTime")}
                  >
                    Show all time
                  </Button>
                ) : undefined
              }
            />
          </>
        ) : (
          <>
            <div className="bk-grid">
              <HeroTile hero={stats.hero} />
              <AccountsTile accounts={stats.accounts} />
            </div>

            <section aria-labelledby="dash-period-title">
              <div className="bk-period-head">
                {periodNavigator}
                {heading.span && (
                  <span className="bk-period-span">{heading.span}</span>
                )}
              </div>

              <StatTiles
                totalIncome={stats.totalIncome}
                totalExpenses={stats.totalExpenses}
                netCashFlow={stats.netCashFlow}
                savingsRate={stats.savingsRate}
                expenseToIncomeRatio={stats.expenseToIncomeRatio}
                sparkMonths={stats.sparkMonths}
                changes={stats.changes}
                averages={stats.averages}
              />

              <MonthlyAverages averages={stats.averages} />

              <div className="bk-grid">
                <MoneyFlowCard
                  groups={stats.categoryGroups.groups}
                  income={stats.totalIncome}
                  spent={stats.totalExpenses}
                  saved={saved}
                  savingsRate={savingsRate}
                  periodLabel={heading.name}
                />
              </div>

              <div className="bk-grid">
                <BalanceHistoryCard
                  balances={stats.chartBalances}
                  granularity={stats.chartGranularity}
                  accounts={stats.accounts}
                  selectedAccountId={
                    selectedAccountId === "all" ? null : selectedAccountId
                  }
                />
                <IncomeExpensesCard
                  buckets={stats.chartBuckets}
                  granularity={stats.chartGranularity}
                />
              </div>
            </section>

            <footer className="bk-footer">
              {stats.transactionCount}{" "}
              {stats.transactionCount === 1 ? "transaction" : "transactions"}{" "}
              {spanText}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
