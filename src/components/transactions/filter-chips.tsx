"use client";

import * as React from "react";
import { X } from "lucide-react";

import { CategoryMarker } from "@/components/shared/category-marker";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

import { PERIOD_PRESETS, derivePeriodPreset } from "./filter-state";
import type { TxFilterState } from "./filter-state";

export interface FilterChip {
  key: string;
  /** Visible text. */
  text: string;
  /** Used in the remove button label: "Remove category Groceries". */
  label: string;
  /** Category name when the chip carries a marker. */
  category?: string;
  patch: Partial<TxFilterState>;
}

function formatEuro(n: number): string {
  const whole = Math.round(n) === n;
  return `${n.toLocaleString("de-DE", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;
}

/** "1 Nov to 28 Nov 2026"; the year is shown once when both ends share it. */
function formatSpan(from: string, to: string): string {
  if (from === to) return formatDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const start = sameYear
    ? formatDate(from).replace(/ \d{4}$/, "")
    : formatDate(from);
  return `${start} to ${formatDate(to)}`;
}

export function periodLabel(
  value: Pick<TxFilterState, "dateFrom" | "dateTo">
): string {
  const preset = derivePeriodPreset(value);
  if (preset !== "custom") {
    return PERIOD_PRESETS.find((p) => p.key === preset)?.label ?? "";
  }
  if (value.dateFrom && value.dateTo) {
    return formatSpan(value.dateFrom, value.dateTo);
  }
  if (value.dateFrom) return `From ${formatDate(value.dateFrom)}`;
  return `Until ${formatDate(value.dateTo ?? "")}`;
}

export function amountLabel(
  value: Pick<TxFilterState, "minAmount" | "maxAmount">
): string {
  const { minAmount: min, maxAmount: max } = value;
  if (min !== undefined && max !== undefined) {
    return `${formatEuro(min)} to ${formatEuro(max)}`;
  }
  if (min !== undefined) return `At least ${formatEuro(min)}`;
  return `At most ${formatEuro(max ?? 0)}`;
}

/** One chip per applied value, in the order search, categories, accounts, period, amount. */
export function buildChips(
  value: TxFilterState,
  accountName: (id: string) => string
): FilterChip[] {
  const chips: FilterChip[] = [];
  const term = value.search.trim();
  if (term) {
    chips.push({
      key: "search",
      text: `“${term}”`,
      label: `search ${term}`,
      patch: { search: "" },
    });
  }
  for (const c of value.categories) {
    chips.push({
      key: `cat:${c}`,
      text: c,
      label: `category ${c}`,
      category: c,
      patch: { categories: value.categories.filter((x) => x !== c) },
    });
  }
  for (const a of value.accounts) {
    const name = accountName(a);
    chips.push({
      key: `acct:${a}`,
      text: name,
      label: `account ${name}`,
      patch: { accounts: value.accounts.filter((x) => x !== a) },
    });
  }
  if (value.dateFrom || value.dateTo) {
    const text = periodLabel(value);
    chips.push({
      key: "period",
      text,
      label: `period ${text}`,
      patch: { dateFrom: undefined, dateTo: undefined },
    });
  }
  if (value.minAmount !== undefined || value.maxAmount !== undefined) {
    const text = amountLabel(value);
    chips.push({
      key: "amount",
      text,
      label: `amount ${text}`,
      patch: { minAmount: undefined, maxAmount: undefined },
    });
  }
  return chips;
}

export interface FilterChipsProps {
  chips: readonly FilterChip[];
  onChange: (patch: Partial<TxFilterState>) => void;
  onClearAll: () => void;
  /** Receives focus when the last chip is gone. */
  focusSearch: () => void;
}

/**
 * "Filtered by" row (spec 7.29): removable chips and "Clear all" from two
 * chips on. After a removal, focus moves to the next chip (the previous one
 * when the last was removed), or to the search field when none is left.
 */
export function FilterChips({
  chips,
  onChange,
  onClearAll,
  focusSearch,
}: FilterChipsProps): React.JSX.Element | null {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const pendingFocus = React.useRef<string | "search" | null>(null);
  const signature = chips.map((c) => c.key).join("|");

  React.useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === "search") {
      focusSearch();
      return;
    }
    const buttons = rootRef.current?.querySelectorAll<HTMLButtonElement>(
      "button[data-chip-key]"
    );
    const next = Array.from(buttons ?? []).find(
      (b) => b.dataset.chipKey === target
    );
    if (next) next.focus();
    else focusSearch();
  }, [signature, focusSearch]);

  if (chips.length === 0) return null;

  const remove = (index: number): void => {
    const neighbour = chips[index + 1] ?? chips[index - 1];
    pendingFocus.current = neighbour ? neighbour.key : "search";
    onChange(chips[index].patch);
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Active filters"
      className="bk-filterbar-chips"
    >
      <span className="bk-filterbar-chips-label">Filtered by</span>
      {chips.map((chip, i) => (
        <span key={chip.key} className="bk-chip">
          {chip.category ? <CategoryMarker category={chip.category} /> : null}
          <span className="bk-chip-text">{chip.text}</span>
          <button
            type="button"
            className="bk-chip-remove"
            data-chip-key={chip.key}
            aria-label={`Remove ${chip.label}`}
            onClick={() => remove(i)}
          >
            <X aria-hidden="true" />
          </button>
        </span>
      ))}
      {chips.length > 1 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="bk-filterbar-clear"
          onClick={() => {
            pendingFocus.current = "search";
            onClearAll();
          }}
        >
          Clear all
        </Button>
      ) : null}
    </div>
  );
}
