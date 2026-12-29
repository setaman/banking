"use client";

import type { ReactNode } from "react";

import { useChartTooltip } from "@/components/charts/chart-tooltip";
import { formatCurrency, formatCurrencyWhole } from "@/lib/format";
import type { CategoryGroup } from "@/lib/stats/category-groups";
import { categoryBgClass, categoryColorVar } from "@/lib/stats/category-colors";
import { cn } from "@/lib/utils";

import { CategoryMarker } from "./category-marker";

interface CategoryBarProps {
  /** `groupCategories(...).groups` (W02, spec 8.6a): never group again here. */
  groups: readonly CategoryGroup[];
  /** Label above the bar (12px 500 secondary). */
  title?: ReactNode;
  /** Muted hint at the right of the label; ignored on phones' first line. */
  hint?: ReactNode;
  /**
   * Interactive legend (Transactions): each item toggles its group. Provide
   * `selectedKey` and `onSelect`. Without `onSelect` the legend is static
   * (Insights) and amounts are rounded to whole euros.
   */
  selectedKey?: string | null;
  /** Called with the group, or null when the pressed group is pressed again. */
  onSelect?: (group: CategoryGroup | null) => void;
  /** Hide the "Other includes …" note. */
  hideNote?: boolean;
  className?: string;
}

const colorName = (g: CategoryGroup): string =>
  g.key === "other" ? "Other" : g.label;

/**
 * Category composition bar (spec 7.31): one stacked bar and a legend with
 * marker, name, amount and integer percent, plus the Other note. Groups come
 * from `groupCategories`. Controlled: the page holds the selected group.
 */
export function CategoryBar({
  groups,
  title,
  hint,
  selectedKey = null,
  onSelect,
  hideNote = false,
  className,
}: CategoryBarProps): React.JSX.Element | null {
  const { activeKey, bind, tooltip } = useChartTooltip();
  if (groups.length === 0) return null;

  const interactive = onSelect !== undefined;
  const money = interactive ? formatCurrency : formatCurrencyWhole;
  const other = groups.find((g) => g.includes.length > 0);
  const total = groups.reduce((sum, g) => sum + g.amount, 0);
  const summary = groups
    .map((g) => `${g.label} ${money(g.amount)}, ${g.percent} %`)
    .join("; ");

  return (
    <div className={cn("bk-catbar", className)}>
      {title || hint ? (
        <div className="bk-catbar-head">
          {title ? <span className="bk-catbar-title">{title}</span> : null}
          {hint ? <span className="bk-catbar-hint">{hint}</span> : null}
        </div>
      ) : null}
      <div role="img" aria-label={summary} className="bk-catbar-bar">
        {groups.map((g) => (
          <div
            key={g.key}
            {...bind(g.key, {
              title: g.label,
              rows: [
                {
                  label: "Amount",
                  value: money(g.amount),
                  color: categoryColorVar(colorName(g)),
                },
                { label: "Share of total", value: `${g.percent} %` },
                { label: "Total", value: money(total) },
              ],
            })}
            className={cn(
              "bk-catbar-seg bk-seg-hit",
              categoryBgClass(colorName(g)),
              activeKey === g.key && "is-active",
              selectedKey !== null && selectedKey !== g.key && "is-dim"
            )}
            style={{ flex: `${g.amount.toFixed(2)} 0 0` }}
          />
        ))}
      </div>
      {tooltip}
      <ul
        className={cn(
          "bk-catbar-legend",
          interactive
            ? "bk-catbar-legend--interactive"
            : "bk-catbar-legend--static"
        )}
      >
        {groups.map((g) => {
          const content = (
            <>
              <CategoryMarker category={colorName(g)} />
              <span className="bk-catbar-name">{g.label}</span>
              <span className="bk-catbar-amt">{money(g.amount)}</span>
              <span className="bk-catbar-pct">{g.percent} %</span>
            </>
          );
          return (
            <li key={g.key}>
              {interactive ? (
                <button
                  type="button"
                  className="bk-catbar-item"
                  aria-pressed={selectedKey === g.key}
                  aria-label={`${g.label} ${money(g.amount)}, ${g.percent} %. ${
                    selectedKey === g.key
                      ? "Show all categories"
                      : "Show only this category"
                  }`}
                  onClick={() => onSelect(selectedKey === g.key ? null : g)}
                >
                  {content}
                </button>
              ) : (
                <span className="bk-catbar-item">{content}</span>
              )}
            </li>
          );
        })}
      </ul>
      {!hideNote && other ? (
        <p className="bk-catbar-note">
          Other includes{" "}
          {other.includes
            .map((c) => `${c.category} ${money(c.amount)}`)
            .join(", ")}
        </p>
      ) : null}
    </div>
  );
}
