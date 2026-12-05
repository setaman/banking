"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  endOfMonth,
  endOfYear,
  format,
  isSameDay,
  startOfMonth,
  startOfYear,
} from "date-fns";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MenuButton } from "@/components/shared/menu-button";
import {
  type DateRange,
  type DateRangePreset,
  type NavigationUnit,
} from "@/hooks/use-date-range";
import type { UnifiedAccount } from "@/lib/banking/types";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  range: DateRange;
  preset: DateRangePreset;
  navigationUnit?: NavigationUnit;
  onPresetChange: (preset: DateRangePreset) => void;
  onCustomRangeChange: (range: DateRange) => void;
  onNavigate?: (direction: 1 | -1) => void;
  canNavigateForward?: boolean;
  canNavigateBack?: boolean;
  /** Text on the label button instead of the period (when a heading names it). */
  triggerLabel?: string;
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

/** Label of the navigator: a calendar month or year in words, else the preset or range. */
export function formatPeriodLabel(
  range: DateRange,
  preset: DateRangePreset,
  navigationUnit: NavigationUnit | undefined
): string {
  if (
    isSameDay(range.from, startOfMonth(range.from)) &&
    isSameDay(range.to, endOfMonth(range.from))
  ) {
    return format(range.from, "MMMM yyyy");
  }
  if (
    isSameDay(range.from, startOfYear(range.from)) &&
    isSameDay(range.to, endOfYear(range.from))
  ) {
    return format(range.from, "yyyy");
  }
  if (preset !== "custom") {
    return presets.find((p) => p.value === preset)?.label ?? "Select period";
  }
  if (navigationUnit === "month") return format(range.from, "MMMM yyyy");
  return `${format(range.from, "d MMM yyyy")} to ${format(range.to, "d MMM yyyy")}`;
}

/**
 * Period navigator (spec 7.2): previous button, label that opens the presets
 * and custom range, next button. The date logic lives in `useDateRange`.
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
  triggerLabel,
  className,
}: DateRangePickerProps): React.JSX.Element {
  const [isOpen, setIsOpen] = React.useState(false);
  const [tempRange, setTempRange] = React.useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({ from: range.from, to: range.to });

  // Keep the calendar highlight in step after arrows or presets move the range.
  React.useEffect(() => {
    setTempRange({ from: range.from, to: range.to });
  }, [range.from, range.to]);

  const label = formatPeriodLabel(range, preset, navigationUnit);

  return (
    <div className={cn("bk-period", className)}>
      <button
        type="button"
        className="bk-period-nav"
        aria-label="Previous period"
        disabled={!onNavigate || !canNavigateBack}
        onClick={() => onNavigate?.(-1)}
      >
        <ChevronLeft aria-hidden="true" />
      </button>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="bk-period-label"
            aria-label={`Period: ${label}. Change period`}
          >
            {triggerLabel ?? label}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto max-w-(--radix-popover-content-available-width) p-0"
          align="end"
          collisionPadding={16}
        >
          <div className="bk-period-pop">
            <div className="bk-period-presets">
              <div className="bk-period-pop-title">Quick select</div>
              {presets.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className="bk-period-preset"
                  aria-pressed={preset === item.value}
                  onClick={() => {
                    onPresetChange(item.value);
                    setIsOpen(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="bk-period-custom">
              <div className="bk-period-pop-title">Custom range</div>
              <Calendar
                mode="range"
                defaultMonth={range.from}
                selected={{ from: tempRange.from, to: tempRange.to }}
                onSelect={(selected) => {
                  if (!selected) return;
                  setTempRange({ from: selected.from, to: selected.to });
                  if (selected.from && selected.to) {
                    onCustomRangeChange({
                      from: selected.from,
                      to: selected.to,
                    });
                  }
                }}
                numberOfMonths={2}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <button
        type="button"
        className="bk-period-nav"
        aria-label="Next period"
        disabled={!onNavigate || !canNavigateForward}
        onClick={() => onNavigate?.(1)}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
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
