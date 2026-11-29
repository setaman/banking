"use client";

import * as React from "react";

import { CategoryMarker } from "@/components/shared/category-marker";
import { AmountField } from "@/components/shared/amount-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { UnifiedAccount } from "@/lib/banking/types";
import { CATEGORIES } from "@/lib/stats/categories";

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

/** Presets apply at once; custom dates apply with "Apply dates". */
export function PeriodPopover({
  dateFrom,
  dateTo,
  onChange,
}: PeriodPopoverProps): React.JSX.Element {
  const uid = React.useId();
  const [open, setOpen] = React.useState(false);
  const [customMode, setCustomMode] = React.useState(false);
  const [from, setFrom] = React.useState(dateFrom ?? "");
  const [to, setTo] = React.useState(dateTo ?? "");
  const fromRef = React.useRef<HTMLInputElement>(null);

  const derived = derivePeriodPreset({ dateFrom, dateTo });
  const selected: TxPeriodPreset = customMode ? "custom" : derived;
  const order = from && to && from > to;

  const handleOpenChange = (next: boolean): void => {
    if (next) {
      setFrom(dateFrom ?? "");
      setTo(dateTo ?? "");
      setCustomMode(false);
    }
    setOpen(next);
  };

  const choose = (key: TxPeriodPreset): void => {
    if (key === "custom") {
      setCustomMode(true);
      fromRef.current?.focus();
      return;
    }
    setCustomMode(false);
    const [f, t] = getPeriodRange(key);
    setFrom(f ?? "");
    setTo(t ?? "");
    onChange({ dateFrom: f, dateTo: t });
  };

  const apply = (): void => {
    if (order) return;
    onChange({ dateFrom: from || undefined, dateTo: to || undefined });
    setOpen(false);
  };

  return (
    <PopoverShell
      title="Period"
      ariaLabel="Filter by period"
      open={open}
      onOpenChange={handleOpenChange}
      trigger={<FilterTrigger label="Period" active={derived !== "all"} />}
    >
      <div role="radiogroup" aria-label="Period presets">
        {PERIOD_PRESETS.map(({ key, label }) => (
          <label key={key} className="bk-filter-row" htmlFor={`${uid}-${key}`}>
            <input
              id={`${uid}-${key}`}
              type="radio"
              name={`${uid}-period`}
              className="bk-filter-radio"
              value={key}
              checked={selected === key}
              onChange={() => choose(key)}
            />
            <span className="bk-filter-row-name">{label}</span>
          </label>
        ))}
      </div>
      <div className="bk-filter-pop-sep" />
      <div className="bk-filter-pop-grid">
        <div className="bk-field">
          <label className="bk-field-label" htmlFor={`${uid}-from`}>
            From
          </label>
          <Input
            ref={fromRef}
            id={`${uid}-from`}
            type="date"
            lang="en-GB"
            className="bk-filter-date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="bk-field">
          <label className="bk-field-label" htmlFor={`${uid}-to`}>
            To
          </label>
          <Input
            id={`${uid}-to`}
            type="date"
            lang="en-GB"
            className="bk-filter-date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>
      {order ? (
        <p className="bk-field-error" role="alert">
          The end date is before the start date.
        </p>
      ) : null}
      <div className="bk-filter-pop-actions">
        <Button type="button" size="sm" onClick={apply} disabled={!!order}>
          Apply dates
        </Button>
      </div>
    </PopoverShell>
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
