"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Plus } from "lucide-react";

import { Panel } from "@/components/shared/panel";
import {
  StarterSuggestions,
  type StarterItem,
} from "@/components/shared/starter-suggestions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToday } from "@/hooks/use-today";
import type { ScenarioRule } from "@/lib/stats/sandbox-projector";

import { RuleEditor } from "./rule-editor";
import { RuleRow } from "./rule-row";
import {
  RULE_TYPES,
  ruleTypeDescription,
  type RecurringOption,
  type RulePatch,
  type RuleType,
} from "./rule-types";

export interface RulesCardProps {
  rules: readonly ScenarioRule[];
  /** Year-10 impact per rule id, from `computeRuleImpacts`; null: no projection. */
  impacts: Readonly<Record<string, number>> | null;
  /** Id of the rule whose editor is open (one at a time), or null. */
  expandedId: string | null;
  /** Open this rule's editor (closing any other), or close with null. */
  onExpand: (id: string | null) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onChange: (id: string, patch: RulePatch) => void;
  onRemove: (id: string) => void;
  /**
   * Add a rule of this type. The parent builds it (`buildRuleDefaults`), adds
   * it (`addRule` returns the id) and calls `onExpand(id)` in the same
   * handler; the card then scrolls the new row into view and focuses its
   * first control.
   */
  onAdd: (type: RuleType) => void;
  /** Fixed payments that can be cancelled (largest first). */
  recurringOptions: readonly RecurringOption[];
  /** Months the baseline averages over, for the footer: "Jun to Oct 2026". */
  spanLabel: string;
}

const FIRST_CONTROL = [
  "input:not([disabled])",
  '[role="combobox"]',
  'button:not([tabindex="-1"])',
]
  .map((sel) => `.bk-rule-editor ${sel}`)
  .join(", ");

/**
 * The What-ifs card (spec 9.4): head with count and Add menu, the divided
 * list of rule rows with an accordion of editors, the starter list while
 * there are no rules, and the baseline footer.
 */
export function RulesCard({
  rules,
  impacts,
  expandedId,
  onExpand,
  onToggle,
  onChange,
  onRemove,
  onAdd,
  recurringOptions,
  spanLabel,
}: RulesCardProps): React.ReactElement {
  const today = useToday();
  const uid = React.useId();
  const titleId = `${uid}-title`;
  const listRef = React.useRef<HTMLUListElement>(null);
  const knownIds = React.useRef<Set<string>>(new Set(rules.map((r) => r.id)));
  const pendingFocus = React.useRef<string | null>(null);
  const menuOpen = React.useRef(false);
  const expandedIdRef = React.useRef<string | null>(expandedId);

  // Focus the first control of the rule that was just added and opened.
  const focusPending = React.useCallback((): void => {
    const target = pendingFocus.current;
    if (!target || menuOpen.current) return;
    pendingFocus.current = null;
    if (expandedIdRef.current !== target) return;
    const row = listRef.current?.querySelector<HTMLElement>(
      `[data-rule-id="${CSS.escape(target)}"]`
    );
    row?.scrollIntoView({ block: "nearest" });
    row
      ?.querySelector<HTMLElement>(FIRST_CONTROL)
      ?.focus({ preventScroll: true });
  }, []);

  React.useEffect(() => {
    expandedIdRef.current = expandedId;
    const added = rules.find((r) => !knownIds.current.has(r.id));
    knownIds.current = new Set(rules.map((r) => r.id));
    if (added) pendingFocus.current = added.id;
    focusPending();
  }, [rules, expandedId, focusPending]);

  const onCount = rules.filter((r) => r.enabled).length;
  const hasRules = rules.length > 0;

  const typeItems: StarterItem[] = RULE_TYPES.map((t) => ({
    id: t.type,
    title: t.title,
    description: ruleTypeDescription(t.type, recurringOptions),
    icon: t.icon,
  }));

  return (
    <Panel as="section" aria-labelledby={titleId} className="bk-rules">
      <div className="bk-rules-head">
        <h2 id={titleId} className="bk-card-title">
          What-ifs
        </h2>
        {hasRules ? (
          <span className="bk-card-meta bk-rules-count">
            {onCount} of {rules.length} on
          </span>
        ) : null}
        {hasRules ? (
          <DropdownMenu
            onOpenChange={(open) => {
              menuOpen.current = open;
            }}
          >
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="bk-rules-add"
              >
                <Plus aria-hidden="true" />
                Add what-if
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              collisionPadding={16}
              aria-label="Add a what-if"
              className="w-72 max-w-(--radix-dropdown-menu-content-available-width) min-w-66 rounded-md p-0 py-1"
              onCloseAutoFocus={(e) => {
                // A rule was added from the menu: its editor takes the focus,
                // not the menu button.
                if (pendingFocus.current) {
                  e.preventDefault();
                  focusPending();
                }
              }}
            >
              {typeItems.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuPrimitive.Item
                    key={item.id}
                    className="bk-menu-item"
                    onSelect={() => {
                      onAdd(item.id as RuleType);
                    }}
                  >
                    {Icon ? <Icon aria-hidden="true" /> : null}
                    <span className="bk-menu-item-body">
                      <span className="bk-menu-item-title">{item.title}</span>
                      <span className="bk-menu-item-desc">
                        {item.description}
                      </span>
                    </span>
                  </DropdownMenuPrimitive.Item>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {hasRules ? (
        <>
          <p className="bk-rules-sub">
            Switch one off to compare. Each shows what it changes in 10 years.
          </p>
          <ul ref={listRef} className="bk-rule-list">
            {rules.map((rule) => {
              const editorId = `${uid}-${rule.id}-editor`;
              const expanded = expandedId === rule.id;
              return (
                <RuleRow
                  key={rule.id}
                  rule={rule}
                  today={today}
                  impact={impacts?.[rule.id] ?? 0}
                  expanded={expanded}
                  editorId={editorId}
                  onExpand={() => onExpand(expanded ? null : rule.id)}
                  onToggle={(enabled) => onToggle(rule.id, enabled)}
                  onRemove={() => onRemove(rule.id)}
                >
                  <RuleEditor
                    rule={rule}
                    today={today}
                    idPrefix={`${uid}-${rule.id}`}
                    recurringOptions={recurringOptions}
                    spanLabel={spanLabel}
                    onChange={(patch) => onChange(rule.id, patch)}
                  />
                </RuleRow>
              );
            })}
          </ul>
          <p className="bk-rules-foot">
            Baseline: your average monthly cash flow from {spanLabel}.
          </p>
        </>
      ) : (
        <div>
          <h3 className="bk-rules-empty-title">Add your first what-if</h3>
          <p className="bk-rules-empty-desc">
            Pick a change. The projection updates as you adjust it.
          </p>
          <StarterSuggestions
            variant="sandbox"
            label="What-if types"
            items={typeItems}
            onSelect={(id) => onAdd(id as RuleType)}
          />
        </div>
      )}
    </Panel>
  );
}
