"use client";

import * as React from "react";

import { CategoryMarker } from "@/components/shared/category-marker";
import {
  DateRangePicker,
  type DateRange,
} from "@/components/shared/date-range-picker";
import { AmountField } from "@/components/shared/amount-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { UnifiedAccount } from "@/lib/banking/types";
import { CATEGORIES } from "@/lib/stats/categories";

import { periodLabel } from "./filter-chips";
import { FilterTrigger } from "./filter-trigger";
import {
  PERIOD_PRESETS,
  derivePeriodPreset,
  getPeriodRange,
} from "./filter-state";
import type { TxFilterState, TxPeriodPreset } from "./filter-state";

type OnChange = (patch: Partial<TxFilterState>) => void;

interface PopoverShellProps {
  title: string;
  ariaLabel: string;
  trigger: React.ReactNode;
  /** "Clear" text button in the head; omitted when nothing can be cleared. */
  onClear?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

function PopoverShell({
  title,
  ariaLabel,
  trigger,
  onClear,
  open,
  onOpenChange,
  children,
}: PopoverShellProps): React.JSX.Element {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        collisionPadding={16}
        aria-label={ariaLabel}
        className="bk-filter-pop"
      >
        <div className="bk-filter-pop-head">
          <span className="bk-filter-pop-title">{title}</span>
          {onClear ? (
            <button
              type="button"
              className="bk-filter-pop-link"
              onClick={onClear}
            >
              Clear
            </button>
          ) : null}
        </div>
        {children}
      </PopoverContent>
    </Popover>
  );
}

function toggle(list: readonly string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

interface CheckRowProps {
  id: string;
  checked: boolean;
  onCheckedChange: () => void;
  count: number;
  children: React.ReactNode;
}

function CheckRow({
  id,
  checked,
  onCheckedChange,
  count,
  children,
}: CheckRowProps): React.JSX.Element {
  return (
    <label
      htmlFor={id}
      className="bk-filter-row"
      data-empty={count === 0 ? "" : undefined}
    >
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <span className="bk-filter-row-name">{children}</span>
      <span className="bk-filter-row-count">{count}</span>
    </label>
  );
}

export interface CategoryPopoverProps {
  selected: readonly string[];
  counts: Readonly<Record<string, number>>;
  onChange: OnChange;
}

/** Twelve categories in app order; options without bookings are muted, not hidden. */
export function CategoryPopover({
  selected,
  counts,
  onChange,
}: CategoryPopoverProps): React.JSX.Element {
  const uid = React.useId();
  return (
    <PopoverShell
      title="Categories"
      ariaLabel="Filter by category"
      trigger={
        <FilterTrigger
          label="Categories"
          count={selected.length}
          active={selected.length > 0}
        />
      }
      onClear={
        selected.length > 0 ? () => onChange({ categories: [] }) : undefined
      }
    >
      {CATEGORIES.map((category) => (
        <CheckRow
          key={category}
          id={`${uid}-${category}`}
          checked={selected.includes(category)}
          onCheckedChange={() =>
            onChange({ categories: toggle(selected, category) })
          }
          count={counts[category] ?? 0}
        >
          <CategoryMarker category={category} />
          {category}
        </CheckRow>
      ))}
    </PopoverShell>
  );
}

export interface AccountPopoverProps {
  accounts: readonly UnifiedAccount[];
  selected: readonly string[];
  counts: Readonly<Record<string, number>>;
  onChange: OnChange;
}

export function AccountPopover({
  accounts,
  selected,
  counts,
  onChange,
}: AccountPopoverProps): React.JSX.Element {
  const uid = React.useId();
  return (
    <PopoverShell
      title="Accounts"
      ariaLabel="Filter by account"
      trigger={
        <FilterTrigger
          label="Accounts"
          count={selected.length}
          active={selected.length > 0}
        />
      }
      onClear={
        selected.length > 0 ? () => onChange({ accounts: [] }) : undefined
      }
    >
      {accounts.map((account) => (
        <CheckRow
          key={account.id}
          id={`${uid}-${account.id}`}
          checked={selected.includes(account.id)}
          onCheckedChange={() =>
            onChange({ accounts: toggle(selected, account.id) })
          }
          count={counts[account.id] ?? 0}
        >
          {account.name}
          {account.status === "closed" ? (
            <span className="bk-filter-row-note">(closed)</span>
          ) : null}
        </CheckRow>
      ))}
    </PopoverShell>
  );
}

export interface PeriodPopoverProps {
  dateFrom?: string;
  dateTo?: string;
  onChange: OnChange;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseIso(value: string | undefined): Date | undefined {
  const m = value ? ISO_DATE.exec(value) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

function toIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const PERIOD_OPTIONS = PERIOD_PRESETS.filter((p) => p.key !== "custom").map(
  (p) => ({ label: p.label, value: p.key })
);

function resolvePeriodPreset(key: string): DateRange | null {
  const [from, to] = getPeriodRange(key as TxPeriodPreset);
  const start = parseIso(from);
  const end = parseIso(to);
  return start && end ? { from: start, to: end } : null;
}

/**
 * Presets and custom dates go through the shared date range picker (spec
 * 7.57); a choice applies with "Apply" and "Cancel" discards it.
 */
export function PeriodPopover({
  dateFrom,
  dateTo,
  onChange,
}: PeriodPopoverProps): React.JSX.Element {
  const preset = derivePeriodPreset({ dateFrom, dateTo });
  const from = parseIso(dateFrom) ?? parseIso(dateTo);
  const to = parseIso(dateTo) ?? from;
  const range = from && to ? { from, to } : null;

  return (
    <DateRangePicker
      trigger="filter"
      commit="apply"
      presets={PERIOD_OPTIONS}
      value={{ preset, range }}
      resolvePreset={resolvePeriodPreset}
      activeLabel={range ? periodLabel({ dateFrom, dateTo }) : undefined}
      onChange={(next) =>
        onChange(
          next.range
            ? { dateFrom: toIso(next.range.from), dateTo: toIso(next.range.to) }
            : { dateFrom: undefined, dateTo: undefined }
        )
      }
    />
  );
}

export interface AmountPopoverProps {
  minAmount?: number;
  maxAmount?: number;
  onChange: OnChange;
}

/** Typed amounts apply on Apply or Enter. They compare the size of a booking. */
export function AmountPopover({
  minAmount,
  maxAmount,
  onChange,
}: AmountPopoverProps): React.JSX.Element {
  const uid = React.useId();
  const [open, setOpen] = React.useState(false);
  const [min, setMin] = React.useState<number | null>(minAmount ?? null);
  const [max, setMax] = React.useState<number | null>(maxAmount ?? null);
  const active = minAmount !== undefined || maxAmount !== undefined;

  const handleOpenChange = (next: boolean): void => {
    if (next) {
      setMin(minAmount ?? null);
      setMax(maxAmount ?? null);
    }
    setOpen(next);
  };

  const apply = (): void => {
    onChange({ minAmount: min ?? undefined, maxAmount: max ?? undefined });
    setOpen(false);
  };

  const clear = (): void => {
    setMin(null);
    setMax(null);
    onChange({ minAmount: undefined, maxAmount: undefined });
    setOpen(false);
  };

  return (
    <PopoverShell
      title="Amount"
      ariaLabel="Filter by amount"
      open={open}
      onOpenChange={handleOpenChange}
      trigger={<FilterTrigger label="Amount" active={active} />}
      onClear={active || min !== null || max !== null ? clear : undefined}
    >
      <div
        className="bk-filter-pop-grid"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
        }}
      >
        <div className="bk-field">
          <label className="bk-field-label" htmlFor={`${uid}-min`}>
            At least
          </label>
          <AmountField
            id={`${uid}-min`}
            size="compact"
            value={min}
            onValueChange={setMin}
            placeholder="0,00"
            aria-describedby={`${uid}-help`}
          />
        </div>
        <div className="bk-field">
          <label className="bk-field-label" htmlFor={`${uid}-max`}>
            At most
          </label>
          <AmountField
            id={`${uid}-max`}
            size="compact"
            value={max}
            onValueChange={setMax}
            placeholder="any"
            aria-describedby={`${uid}-help`}
          />
        </div>
      </div>
      <p id={`${uid}-help`} className="bk-filter-pop-help">
        Compares the size of each booking, so income and expenses both match.
      </p>
      <div className="bk-filter-pop-actions">
        <Button type="button" size="sm" onClick={apply}>
          Apply
        </Button>
      </div>
    </PopoverShell>
  );
}
