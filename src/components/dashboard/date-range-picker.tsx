"use client";

import * as React from "react";
import {
  endOfMonth,
  endOfYear,
  format,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfYear,
} from "date-fns";

import {
  DateRangePicker as SharedDateRangePicker,
  type DateRangeValue,
} from "@/components/shared/date-range-picker";
import { MenuButton } from "@/components/shared/menu-button";
import {
  type DateRange,
  type DateRangePreset,
  type NavigationUnit,
} from "@/hooks/use-date-range";
import type { UnifiedAccount } from "@/lib/banking/types";
import { formatDateRange } from "@/lib/format";

interface DateRangePickerProps {
  range: DateRange;
  preset: DateRangePreset;
  navigationUnit?: NavigationUnit;
  onPresetChange: (preset: DateRangePreset) => void;
  onCustomRangeChange: (range: DateRange) => void;
  onNavigate?: (direction: 1 | -1) => void;
  canNavigateForward?: boolean;
  canNavigateBack?: boolean;
  /** Name shown on the label button. */
  activeLabel: string;
  /** Wraps the label button in an <h2> with this id (spec 7.6). */
  headingId?: string;
  className?: string;
}

const presets: Array<{ label: string; value: DateRangePreset }> = [
  { label: "Last 7 days", value: "last7days" },
  { label: "Last 30 days", value: "last30days" },
  { label: "This month", value: "thisMonth" },
  { label: "Last month", value: "lastMonth" },
  { label: "Last 3 months", value: "last3months" },
  { label: "Last 6 months", value: "last6months" },
  { label: "Last 12 months", value: "last12months" },
  { label: "This year", value: "thisYear" },
  { label: "Last year", value: "lastYear" },
  { label: "All time", value: "allTime" },
];

export interface PeriodHeading {
  /** The button text. */
  readonly name: string;
  /** The days actually covered, or null when `name` already states them. */
  readonly span: string | null;
}

/**
 * Name and exact days of the period (spec 7.2, 9.1). The days are given once:
 * `span` is null when the name already states them. `coveredTo` is the
 * period's effective end (clamped to today).
 */
export function formatPeriodHeading(
  range: DateRange,
  preset: DateRangePreset,
  coveredTo: Date
): PeriodHeading {
  const inProgress = coveredTo < startOfDay(range.to);
  if (
    isSameDay(range.from, startOfMonth(range.from)) &&
    isSameDay(range.to, endOfMonth(range.from))
  ) {
    return {
      name: format(range.from, "MMMM yyyy"),
      span: inProgress
        ? formatDateRange(range.from, coveredTo, { year: false })
        : null,
    };
  }
  if (
    isSameDay(range.from, startOfYear(range.from)) &&
    isSameDay(range.to, endOfYear(range.from))
  ) {
    return {
      name: format(range.from, "yyyy"),
      span: inProgress
        ? formatDateRange(range.from, coveredTo, { year: false })
        : null,
    };
  }
  if (preset !== "custom") {
    return {
      name: presets.find((p) => p.value === preset)?.label ?? "Select period",
      span: formatDateRange(range.from, coveredTo),
    };
  }
  return { name: formatDateRange(range.from, range.to), span: null };
}

/**
 * Period navigator (spec 7.2): label button that opens the presets
 * and custom range, then previous and next buttons. The date logic lives in `useDateRange`; the
 * popover is the shared date range picker (spec 7.57).
 */
export function DateRangePicker({
  range,
  preset,
  navigationUnit,
  onPresetChange,
  onCustomRangeChange,
  onNavigate,
  canNavigateForward = false,
  canNavigateBack = false,
  activeLabel,
  headingId,
  className,
}: DateRangePickerProps): React.JSX.Element {
  const handleChange = (next: DateRangeValue): void => {
    if (next.preset === "custom") {
      if (next.range) onCustomRangeChange(next.range);
      return;
    }
    onPresetChange(next.preset as DateRangePreset);
  };

  return (
    <SharedDateRangePicker
      trigger="navigator"
      presets={presets}
      value={{ preset, range }}
      onChange={handleChange}
      activeLabel={activeLabel}
      headingId={headingId}
      onNavigate={onNavigate}
      canNavigateBack={canNavigateBack}
      canNavigateForward={canNavigateForward}
      navigationUnit={navigationUnit}
      className={className}
    />
  );
}

interface AccountFilterProps {
  accounts: readonly UnifiedAccount[];
  /** `"all"` or an account id. */
  value: string;
  onValueChange: (value: string) => void;
}

/** Account filter (spec 7.2): a menu button next to the period navigator. */
export function AccountFilter({
  accounts,
  value,
  onValueChange,
}: AccountFilterProps): React.JSX.Element {
  const options = [
    { value: "all", label: "All accounts" },
    ...accounts.map((account) => ({
      value: account.id,
      label:
        account.status === "closed" ? `${account.name} (closed)` : account.name,
      description: account.iban
        ? `IBAN ending ${account.iban.slice(-4)}`
        : undefined,
    })),
  ];
  return (
    <MenuButton
      label="Account"
      caption="Filter by account"
      options={options}
      value={value}
      onValueChange={onValueChange}
    />
  );
}
