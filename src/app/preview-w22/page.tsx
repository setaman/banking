"use client";

import { useEffect, useMemo, useState } from "react";

import { getTotalBalance } from "@/actions/accounts.actions";
import { getTransactions } from "@/actions/transactions.actions";
import { RulesCard } from "@/components/sandbox/rules-card";
import { ScenarioMenu } from "@/components/sandbox/scenario-menu";
import {
  buildRuleDefaults,
  toRecurringOptions,
  type RuleType,
} from "@/components/sandbox/rule-types";
import { useScenarios } from "@/hooks/use-scenarios";
import { detectRecurring } from "@/lib/stats/categories";
import { calculateMonthlyFlow } from "@/lib/stats/calculations";
import { getCompleteMonths, monthOf } from "@/lib/stats/complete-months";
import { computeRuleImpacts } from "@/lib/stats/sandbox-projector";
import type { UnifiedTransaction } from "@/lib/banking/types";

export default function Preview() {
  const [txs, setTxs] = useState<UnifiedTransaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [ready, setReady] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const s = useScenarios();
  useEffect(() => {
    Promise.all([
      getTransactions(undefined, { excludeInternal: true }),
      getTotalBalance(),
    ]).then(([t, b]) => {
      setTxs(t);
      setBalance(b);
      setReady(true);
    });
  }, []);
  const cm = useMemo(() => getCompleteMonths(txs), [txs]);
  const options = useMemo(
    () =>
      toRecurringOptions(
        detectRecurring(txs.filter((t) => cm.months.includes(monthOf(t.bookingDate))))
      ),
    [txs, cm]
  );
  const rules = useMemo(
    () => s.scenarios[s.activeScenarioId]?.rules ?? [],
    [s.scenarios, s.activeScenarioId]
  );
  const flow = useMemo(() => calculateMonthlyFlow(txs), [txs]);
  const impacts = computeRuleImpacts(balance, flow, rules);
  const [seed, setSeed] = useState(false);
  useEffect(() => {
    setSeed(new URLSearchParams(window.location.search).get("seed") === "1");
  }, []);
  useEffect(() => {
    if (!seed || options.length === 0 || rules.length > 0) return;
    (["recurring", "onetime", "subscription", "investment"] as RuleType[]).forEach(
      (t) => s.addRule(buildRuleDefaults(t, options, []))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, options]);

  const add = (type: RuleType) => {
    const id = s.addRule(buildRuleDefaults(type, options, rules));
    setExpandedId(id);
  };
  if (!ready) return null;
  return (
    <main className="bk p-6" style={{ maxWidth: 520 }}>
      <ScenarioMenu
        scenarios={Object.values(s.scenarios)}
        activeId={s.activeScenarioId}
        onSelect={s.setActiveScenarioId}
        onSaveAsNew={s.saveAsNew}
        onRename={s.renameScenario}
        onDelete={s.deleteScenario}
      />
      <RulesCard
        rules={rules}
        impacts={impacts}
        expandedId={expandedId}
        onExpand={setExpandedId}
        onToggle={(id, enabled) => s.updateRule(id, { enabled })}
        onChange={s.updateRule}
        onRemove={s.removeRule}
        onAdd={add}
        recurringOptions={options}
        spanLabel={cm.spanLabel}
      />
    </main>
  );
}
