"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";

import { getTotalBalance } from "@/actions/accounts.actions";
import { getTransactions } from "@/actions/transactions.actions";
import { ComparisonChart } from "@/components/sandbox/comparison-chart";
import { ResultBar } from "@/components/sandbox/result-bar";
import { RESULT_HERO_ID, ResultHero } from "@/components/sandbox/result-hero";
import { RulesCard } from "@/components/sandbox/rules-card";
import {
  buildRuleDefaults,
  sortRecurringOptions,
  type RecurringOption,
  type RulePatch,
  type RuleType,
} from "@/components/sandbox/rule-types";
import { SafetyCompare } from "@/components/sandbox/safety-compare";
import type { SandboxChartEvent } from "@/components/sandbox/comparison-chart";
import { ScenarioMenu } from "@/components/sandbox/scenario-menu";
import { Callout } from "@/components/shared/callout";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useScenarios } from "@/hooks/use-scenarios";
import type { UnifiedTransaction } from "@/lib/banking/types";
import { formatDate } from "@/lib/format";
import {
  calculateEmergencyFund,
  calculateMonthlyFlow,
} from "@/lib/stats/calculations";
import { detectRecurring } from "@/lib/stats/categories";
import {
  getCompleteMonths,
  listCompleteMonths,
  monthEnd,
  monthOf,
  nextMonth,
  MIN_COMPLETE_MONTHS,
  todayIso,
} from "@/lib/stats/complete-months";
import {
  calculateSandboxPrediction,
  computeRuleImpacts,
  type ScenarioRule,
} from "@/lib/stats/sandbox-projector";

const DESCRIPTION =
  "Try what-ifs on your projected balance. Your real data never changes; scenarios are saved on this device.";
const UNDO_MS = 6000;

/** Month before `today`'s month, as `YYYY-MM`. */
function previousMonth(today: string): string {
  const [year, month] = monthOf(today).split("-").map(Number);
  return month === 1
    ? `${year - 1}-12`
    : `${year}-${String(month - 1).padStart(2, "0")}`;
}

/** Date after which `needed` more complete months exist, as an ISO date. */
function checkBackDate(
  completeMonths: readonly string[],
  needed: number,
  today: string
): string {
  let month = completeMonths[completeMonths.length - 1] ?? previousMonth(today);
  for (let i = 0; i < needed; i++) month = nextMonth(month);
  return monthEnd(month);
}

function SandboxSkeleton(): React.JSX.Element {
  return (
    <div
      className="bk-sbx"
      aria-busy="true"
      aria-label="Loading sandbox"
      role="status"
    >
      <PageHeader title="Sandbox" description={DESCRIPTION} />
      <div className="bk-sbx-layout">
        <Skeleton className="bk-sbx-rules h-96" />
        <div className="bk-sbx-results">
          <Skeleton className="h-48 rounded-lg" />
          <Skeleton className="h-80" />
          <Skeleton className="h-40" />
        </div>
      </div>
    </div>
  );
}

/**
 * Sandbox page (spec 9.4): the what-if rules are the cause, the hero, chart
 * and safety net are the effect. The data never leaves the device; scenarios
 * live in local storage.
 */
export default function SandboxPage(): React.JSX.Element {
  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // The open editor belongs to one scenario; a different scenario starts with
  // its first rule open (the default below).
  const [expanded, setExpanded] = useState<{
    scope: string;
    id: string | null;
  } | null>(null);

  const {
    scenarios,
    activeScenarioId,
    setActiveScenarioId,
    addRule,
    restoreRule,
    updateRule,
    removeRule,
    saveAsNew,
    renameScenario,
    deleteScenario,
  } = useScenarios();

  useEffect(() => {
    let cancelled = false;
    async function loadData(): Promise<void> {
      try {
        setLoading(true);
        setError(null);
        const [txData, balanceData] = await Promise.all([
          getTransactions(undefined, { excludeInternal: true }),
          getTotalBalance(),
        ]);
        if (cancelled) return;
        setTransactions(txData);
        setTotalBalance(balanceData);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to load sandbox data:", err);
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const today = todayIso();
  const completeMonths = useMemo(
    () => listCompleteMonths(transactions, today),
    [transactions, today]
  );
  const complete = useMemo(
    () => getCompleteMonths(transactions, { today }),
    [transactions, today]
  );

  const monthlyCashFlow = useMemo(
    () => calculateMonthlyFlow(transactions),
    [transactions]
  );

  // Fixed regular payments over the complete months only, one per payee,
  // largest first. Variable groups (groceries, dining) cannot be cancelled.
  const recurringOptions = useMemo((): RecurringOption[] => {
    const months = new Set(complete.months);
    const subset = transactions.filter((tx) =>
      months.has(monthOf(tx.bookingDate))
    );
    return sortRecurringOptions(
      detectRecurring(subset)
        .filter((group) => group.isFixed)
        .map((group) => ({
          name: group.counterparty,
          monthlyAmount: Math.abs(group.monthlyAmount),
        }))
    );
  }, [transactions, complete.months]);

  const rules = useMemo(
    (): ScenarioRule[] => scenarios[activeScenarioId]?.rules ?? [],
    [scenarios, activeScenarioId]
  );

  const prediction = useMemo(
    () => calculateSandboxPrediction(totalBalance, monthlyCashFlow, rules),
    [totalBalance, monthlyCashFlow, rules]
  );
  const impacts = useMemo(
    () => computeRuleImpacts(totalBalance, monthlyCashFlow, rules),
    [totalBalance, monthlyCashFlow, rules]
  );
  const emergency = useMemo(
    () => calculateEmergencyFund(totalBalance, transactions),
    [totalBalance, transactions]
  );

  const events = useMemo(
    (): SandboxChartEvent[] =>
      rules
        .filter((r) => r.enabled && r.type === "onetime")
        .map((r) => ({
          month: (r.targetYear ?? 1) * 12,
          name: r.name,
          amount: r.amount,
        })),
    [rules]
  );

  const expandedId =
    expanded &&
    expanded.scope === activeScenarioId &&
    (expanded.id === null || rules.some((r) => r.id === expanded.id))
      ? expanded.id
      : (rules[0]?.id ?? null);

  const onExpand = useCallback(
    (id: string | null): void => setExpanded({ scope: activeScenarioId, id }),
    [activeScenarioId]
  );

  const onAdd = (type: RuleType): void => {
    const id = addRule(buildRuleDefaults(type, recurringOptions, rules));
    setExpanded({ scope: activeScenarioId, id });
  };

  const onChange = (id: string, patch: RulePatch): void =>
    updateRule(id, patch);

  const onToggle = (id: string, enabled: boolean): void =>
    updateRule(id, { enabled });

  const onRemove = (id: string): void => {
    const index = rules.findIndex((r) => r.id === id);
    const rule = rules[index];
    if (!rule) return;
    removeRule(id);
    toast(`Removed ${rule.name}`, {
      duration: UNDO_MS,
      action: { label: "Undo", onClick: () => restoreRule(rule, index) },
    });
  };

  if (loading && transactions.length === 0 && !error) {
    return <SandboxSkeleton />;
  }

  if (error) {
    return (
      <div className="bk-sbx">
        <PageHeader title="Sandbox" description={DESCRIPTION} />
        <Callout
          title="The sandbox could not be loaded"
          description={error}
          onRetry={() => setReloadKey((k) => k + 1)}
          retryLabel="Try again"
        />
      </div>
    );
  }

  if (prediction.status === "insufficient-data") {
    const have = completeMonths.length;
    const needed = Math.max(1, MIN_COMPLETE_MONTHS - have);
    const when = formatDate(checkBackDate(completeMonths, needed, today));
    return (
      <div className="bk-sbx">
        <PageHeader title="Sandbox" description={DESCRIPTION} />
        <EmptyState
          level="page"
          icon={FlaskConical}
          title="Not enough history yet"
          description={`The sandbox needs ${MIN_COMPLETE_MONTHS} complete months of transactions to project your balance. You have ${have === 0 ? "none" : have} so far, so check back after ${when}.`}
          action={
            <Button asChild variant="secondary">
              <Link href="/transactions">View transactions</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { points, meanMonthlyNet } = prediction;
  const end = points[points.length - 1];
  const hasRules = rules.length > 0;
  const enabledCount = rules.filter((r) => r.enabled).length;
  const avgSpending = emergency.avgMonthlyExpenses;
  const cover = (balance: number): number =>
    avgSpending > 0 ? balance / avgSpending : 0;

  return (
    <div className="bk-sbx">
      <PageHeader
        title="Sandbox"
        description={DESCRIPTION}
        actions={
          <ScenarioMenu
            scenarios={Object.values(scenarios).map((s) => ({
              id: s.id,
              name: s.name,
            }))}
            activeId={activeScenarioId}
            onSelect={setActiveScenarioId}
            onSaveAsNew={saveAsNew}
            onRename={renameScenario}
            onDelete={deleteScenario}
          />
        }
      />
      <div className="bk-sbx-layout">
        <div className="bk-sbx-rules">
          <RulesCard
            rules={rules}
            impacts={impacts}
            expandedId={expandedId}
            onExpand={onExpand}
            onToggle={onToggle}
            onChange={onChange}
            onRemove={onRemove}
            onAdd={onAdd}
            recurringOptions={recurringOptions}
            spanLabel={complete.spanLabel}
          />
        </div>
        <div className="bk-sbx-results">
          <ResultHero
            points={points}
            ruleCount={rules.length}
            enabledCount={enabledCount}
            balance={totalBalance}
            meanMonthlyNet={meanMonthlyNet}
            spanLabel={complete.spanLabel}
          />
          <ComparisonChart
            points={points}
            events={events}
            hasRules={hasRules}
          />
          <SafetyCompare
            todayMonths={cover(totalBalance)}
            baselineMonths={cover(end.baseline)}
            scenarioMonths={hasRules ? cover(end.scenario) : null}
            averageSpending={avgSpending}
            spanLabel={complete.spanLabel}
          />
        </div>
      </div>
      <ResultBar
        targetId={RESULT_HERO_ID}
        compare={hasRules}
        difference={end.scenario - end.baseline}
        projected={hasRules ? end.scenario : end.baseline}
      />
    </div>
  );
}
