"use client";

import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { isSameDay, startOfDay, startOfMonth, subMonths } from "date-fns";
import { Dialog as DialogPrimitive } from "radix-ui";

import { FilterTrigger } from "@/components/transactions/filter-trigger";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { DateRange, NavigationUnit } from "@/hooks/use-date-range";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";

export type { DateRange };

export interface DateRangeValue {
  preset: string;
  /** `null` means "All time". */
  range: DateRange | null;
}

export interface DateRangePickerProps {
  /** Quick-select rows in order; Transactions passes "All time" first. */
  presets: readonly { label: string; value: string }[];
  value: DateRangeValue;
  onChange: (v: DateRangeValue) => void;
  /** Dashboard "‹ label ›" navigator, or the Transactions filter trigger (spec 7.28). */
  trigger: "navigator" | "filter";
  /** Text on the Transactions filter trigger. Not used by the navigator: the navigator always shows the period. */
  triggerLabel?: string;
  /** Name of the active period; read out by assistive tech. */
  activeLabel?: string;
  /** When set, the label button is wrapped in an <h2> with this id (spec 7.6). */
  headingId?: string;
  /** `"apply"` keeps a draft behind an Apply/Cancel footer; `"immediate"` commits at once. */
  commit?: "immediate" | "apply";
  /** Range of a preset, so the draft can show it before Apply. */
  resolvePreset?: (preset: string) => DateRange | null;
  onNavigate?: (d: 1 | -1) => void;
  canNavigateBack?: boolean;
  canNavigateForward?: boolean;
  navigationUnit?: NavigationUnit;
  numberOfMonths?: 1 | 2;
  align?: "start" | "end";
  className?: string;
}

/** Below this viewport width a second month no longer fits next to the trigger. */
const TWO_MONTH_QUERY = "(min-width: 1040px)";

function subscribeWide(notify: () => void): () => void {
  const query = window.matchMedia(TWO_MONTH_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/**
 * react-day-picker only treats `selected` as controlled when `onSelect` is set;
 * otherwise it keeps its own range and uses `selected` just once. The picker
 * owns the selection (`pickDay`), so this is a deliberate no-op.
 */
const ignoreSelect = (): void => {};

/** Below this viewport width the picker is a bottom sheet, not a popover. */
const PHONE_QUERY = "(max-width: 719px)";

function subscribePhone(notify: () => void): () => void {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function useIsPhone(): boolean {
  return React.useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  );
}

function useCanShowTwoMonths(): boolean {
  return React.useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(TWO_MONTH_QUERY).matches,
    () => true
  );
}

const UNIT_WORD: Record<Exclude<NavigationUnit, null>, string> = {
  week: "week",
  month: "month",
  year: "year",
  days: "period",
};

interface Draft {
  preset: string;
  from: Date | undefined;
  to: Date | undefined;
}

function toDraft(value: DateRangeValue): Draft {
  return {
    preset: value.preset,
    from: value.range?.from,
    to: value.range?.to,
  };
}

/**
 * Date range picker (spec 7.57): a Quick select column and a calendar of one
 * or two months in a popover. The trigger is either the Dashboard's period
 * navigator or the Transactions filter trigger. The popover stays inside the
 * content column so it never covers the sidebar.
 */
export function DateRangePicker({
  presets,
  value,
  onChange,
  trigger,
  triggerLabel,
  activeLabel,
  headingId,
  commit = "immediate",
  resolvePreset,
  onNavigate,
  canNavigateBack = false,
  canNavigateForward = false,
  navigationUnit,
  numberOfMonths = 2,
  align = "start",
  className,
}: DateRangePickerProps): React.JSX.Element {
  const uid = React.useId();
  const [open, setOpen] = React.useState(false);
  const [boundary, setBoundary] = React.useState<Element | null>(null);
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(value));
  // First click of a custom range waits here for the second one.
  const [anchor, setAnchor] = React.useState<Date | null>(null);
  const [sheetBottom, setSheetBottom] = React.useState(0);
  const canShowTwo = useCanShowTwoMonths();
  const phone = useIsPhone();
  const months = numberOfMonths === 2 && canShowTwo ? 2 : 1;
  const applyMode = commit === "apply";

  const fromTime = value.range?.from.getTime();
  const toTime = value.range?.to.getTime();
  // Follow the committed value (arrows, presets, URL) while the draft is idle.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setDraft({
      preset: value.preset,
      from: fromTime === undefined ? undefined : new Date(fromTime),
      to: toTime === undefined ? undefined : new Date(toTime),
    });
    setAnchor(null);
  }, [value.preset, fromTime, toTime]);

  const handleOpenChange = (next: boolean): void => {
    if (next) {
      setBoundary(document.querySelector(".bk-content"));
      // The sheet sits on top of the phone tab bar.
      const bar = document.querySelector(".bk-bottombar");
      setSheetBottom(
        bar
          ? Math.max(0, window.innerHeight - bar.getBoundingClientRect().top)
          : 0
      );
      setDraft(toDraft(value));
      setAnchor(null);
    }
    setOpen(next);
  };

  const choosePreset = (preset: string): void => {
    const range = resolvePreset ? resolvePreset(preset) : null;
    if (applyMode) {
      setDraft({ preset, from: range?.from, to: range?.to });
      setAnchor(null);
      return;
    }
    onChange({ preset, range });
    setOpen(false);
  };

  const pickDay = (day: Date): void => {
    const date = startOfDay(day);
    if (!anchor) {
      setAnchor(date);
      setDraft({ preset: "custom", from: date, to: undefined });
      return;
    }
    const [from, to] = date < anchor ? [date, anchor] : [anchor, date];
    setAnchor(null);
    setDraft({ preset: "custom", from, to });
    if (!applyMode) onChange({ preset: "custom", range: { from, to } });
  };

  const draftRange: DateRange | null =
    draft.from && draft.to ? { from: draft.from, to: draft.to } : null;
  const draftIsAllTime = draft.preset !== "custom" && draftRange === null;
  const canApply = draftRange !== null || draftIsAllTime;
  const unchanged =
    draft.preset === value.preset &&
    (draftRange === null
      ? value.range === null
      : value.range !== null &&
        isSameDay(draftRange.from, value.range.from) &&
        isSameDay(draftRange.to, value.range.to));

  const apply = (): void => {
    if (!canApply) return;
    onChange({ preset: draft.preset, range: draftRange });
    setOpen(false);
  };

  const cancel = (): void => {
    setDraft(toDraft(value));
    setAnchor(null);
    setOpen(false);
  };

  // Days after today are not selectable and the band never covers them.
  const today = useToday();
  const shown =
    draft.from && draft.from <= today
      ? {
          from: draft.from,
          to: new Date(
            Math.min((draft.to ?? draft.from).getTime(), today.getTime())
          ),
        }
      : undefined;
  // Last panel = month of the range end, never after the current month; the
  // panel before it comes first. No range ("All time"): last month | this month.
  const lastMonth = startOfMonth(
    value.range && value.range.to < today ? value.range.to : today
  );
  const defaultMonth = subMonths(lastMonth, months - 1);

  const triggerButton =
    trigger === "navigator" ? (
      <button type="button" className="bk-period-label">
        <span className="bk-period-name">{activeLabel ?? "Select period"}</span>
        <ChevronDown className="bk-period-caret" aria-hidden="true" />
      </button>
    ) : (
      <FilterTrigger
        label={triggerLabel ?? "Period"}
        className={className}
        active={value.range !== null}
        aria-label={
          value.range !== null && activeLabel
            ? `${triggerLabel ?? "Period"}: ${activeLabel}`
            : undefined
        }
      />
    );

  const unitWord = navigationUnit ? UNIT_WORD[navigationUnit] : "period";

  const presetList = presets.map((item) =>
    applyMode ? (
      <label key={item.value} className="bk-period-preset">
        <input
          type="radio"
          name={`${uid}-preset`}
          className="bk-sr-only"
          value={item.value}
          checked={draft.preset === item.value}
          onChange={() => choosePreset(item.value)}
        />
        {item.label}
      </label>
    ) : (
      <button
        key={item.value}
        type="button"
        className="bk-period-preset"
        aria-pressed={value.preset === item.value}
        onClick={() => choosePreset(item.value)}
      >
        {item.label}
      </button>
    )
  );

  const pickerBody = (
    <>
      <div className="bk-period-pop">
        <div className="bk-period-presets">
          <div className="bk-period-pop-title">Quick select</div>
          {applyMode ? (
            <div role="radiogroup" aria-label="Period presets">
              {presetList}
            </div>
          ) : (
            presetList
          )}
        </div>
        <div className="bk-period-custom">
          <div className="bk-period-pop-title">Custom range</div>
          <Calendar
            mode="range"
            defaultMonth={defaultMonth}
            selected={shown}
            disabled={{ after: today }}
            endMonth={today}
            onSelect={ignoreSelect}
            onDayClick={pickDay}
            numberOfMonths={months}
          />
        </div>
      </div>
      {applyMode ? (
        <div className="bk-period-foot">
          <Button type="button" variant="ghost" size="sm" onClick={cancel}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={apply}
            disabled={!canApply || unchanged}
          >
            Apply
          </Button>
        </div>
      ) : null}
    </>
  );

  const wrap = (node: React.ReactNode): React.ReactNode =>
    headingId ? (
      <h2 id={headingId} className="bk-period-title">
        {node}
      </h2>
    ) : (
      node
    );

  const popover = phone ? (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      {wrap(
        <DialogPrimitive.Trigger asChild>
          {triggerButton}
        </DialogPrimitive.Trigger>
      )}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="bk-datesheet-overlay" />
        <DialogPrimitive.Content
          className="bk-datesheet"
          style={
            { "--bk-sheet-bottom": `${sheetBottom}px` } as React.CSSProperties
          }
          aria-describedby={undefined}
          aria-modal="true"
        >
          <DialogPrimitive.Title className="bk-sr-only">
            Choose period
          </DialogPrimitive.Title>
          {pickerBody}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  ) : (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {wrap(<PopoverTrigger asChild>{triggerButton}</PopoverTrigger>)}
      <PopoverContent
        className="bk-datepop w-auto p-0"
        align={align}
        sideOffset={6}
        collisionBoundary={boundary ?? undefined}
        collisionPadding={16}
        aria-label="Choose period"
      >
        {pickerBody}
      </PopoverContent>
    </Popover>
  );

  if (trigger === "filter") return popover;

  return (
    <div className={cn("bk-period", className)}>
      {popover}
      <button
        type="button"
        className="bk-period-nav"
        aria-label={`Previous ${unitWord}`}
        disabled={!onNavigate || !canNavigateBack}
        onClick={() => onNavigate?.(-1)}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <button
        type="button"
        className="bk-period-nav"
        aria-label={`Next ${unitWord}`}
        disabled={!onNavigate || !canNavigateForward}
        onClick={() => onNavigate?.(1)}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}
