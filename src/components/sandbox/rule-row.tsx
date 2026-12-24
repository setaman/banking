"use client";

import * as React from "react";
import { ChevronDown, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { ScenarioRule } from "@/lib/stats/sandbox-projector";

import { signedWhole, summarizeRule } from "./rule-types";

export interface RuleRowProps {
  rule: ScenarioRule;
  /** Today, shared with the editor so both name the same months. */
  today: Date;
  /** Year-10 effect of the rule in euros (what it would add when off). */
  impact: number;
  expanded: boolean;
  /** Id of the editor region this row controls. */
  editorId: string;
  onExpand: () => void;
  onToggle: (enabled: boolean) => void;
  onRemove: () => void;
  /** The editor; rendered inside the region, which is hidden when collapsed. */
  children?: React.ReactNode;
}

/**
 * One what-if (spec 7.41): switch, disclosure button with name and summary,
 * the impact in 10 years, a remove button, and the editor under the row.
 * No type pills, coloured borders or nested panels.
 */
export function RuleRow({
  rule,
  today,
  impact,
  expanded,
  editorId,
  onExpand,
  onToggle,
  onRemove,
  children,
}: RuleRowProps): React.ReactElement {
  const rounded = Math.round(impact);
  const tone =
    rounded > 0 ? "bk-rule-pos" : rounded < 0 ? "bk-rule-neg" : "bk-rule-flat";

  return (
    <li
      className={cn("bk-rule", !rule.enabled && "is-off")}
      data-rule-id={rule.id}
    >
      <div className="bk-rule-row">
        <Switch
          className="bk-rule-switch"
          checked={rule.enabled}
          onCheckedChange={onToggle}
          aria-label={`Include ${rule.name}`}
        />
        <button
          type="button"
          className="bk-rule-main"
          aria-expanded={expanded}
          aria-controls={editorId}
          onClick={onExpand}
        >
          <span className="bk-rule-name">
            <span>{rule.name}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </span>
          <span className="bk-rule-sum">{summarizeRule(rule, today)}</span>
        </button>
        <div className="bk-rule-impact">
          <span className={cn("bk-rule-impact-v", rule.enabled && tone)}>
            {signedWhole(impact)}
          </span>
          <span className="bk-rule-impact-k">
            {rule.enabled ? "in 10 years" : "if switched on"}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="bk-rule-del"
          aria-label={`Remove ${rule.name}`}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div id={editorId} className="bk-rule-editor" hidden={!expanded}>
        {expanded ? children : null}
      </div>
    </li>
  );
}
