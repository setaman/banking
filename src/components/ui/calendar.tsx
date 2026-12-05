"use client";

import * as React from "react";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { DayPicker, type DayButton } from "react-day-picker";

import { cn } from "@/lib/utils";

type ComponentsProp = React.ComponentProps<typeof DayPicker>["components"];

/* Module-level so their identity is stable: inline components would remount
   the whole calendar on every render and drop focus, closing the popover. */
const CalendarRoot: NonNullable<ComponentsProp>["Root"] = ({
  className,
  rootRef,
  ...rest
}) => (
  <div data-slot="calendar" ref={rootRef} className={cn(className)} {...rest} />
);

const CalendarChevron: NonNullable<ComponentsProp>["Chevron"] = ({
  orientation,
  className,
  ...rest
}) => {
  if (orientation === "left") {
    return <ChevronLeftIcon className={className} {...rest} />;
  }
  if (orientation === "right") {
    return <ChevronRightIcon className={className} {...rest} />;
  }
  return <ChevronDownIcon className={className} {...rest} />;
};

/**
 * Calendar (spec 7.57): react-day-picker styled by `.bk-cal-*` in
 * `src/styles/bk/date-picker.css`. Outside days are hidden by default so each
 * day shows once when two months sit side by side; weeks start on Monday.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = false,
  weekStartsOn = 1,
  captionLayout = "label",
  components,
  ...props
}: React.ComponentProps<typeof DayPicker>): React.JSX.Element {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      weekStartsOn={weekStartsOn}
      captionLayout={captionLayout}
      className={cn("bk-cal", className)}
      classNames={{
        root: "bk-cal-root",
        months: "bk-cal-months",
        month: "bk-cal-month",
        nav: "bk-cal-nav",
        button_previous: "bk-cal-nav-btn",
        button_next: "bk-cal-nav-btn",
        month_caption: "bk-cal-caption",
        caption_label: "bk-cal-caption-label",
        month_grid: "bk-cal-grid",
        weekdays: "bk-cal-weekdays",
        weekday: "bk-cal-weekday",
        weeks: "bk-cal-weeks",
        week: "bk-cal-week",
        week_number_header: "bk-cal-weekday",
        week_number: "bk-cal-weekday",
        day: "bk-cal-day",
        day_button: "bk-cal-day-btn",
        range_start: "bk-cal-range-start",
        range_middle: "bk-cal-range-middle",
        range_end: "bk-cal-range-end",
        selected: "bk-cal-selected",
        today: "bk-cal-today",
        outside: "bk-cal-outside",
        disabled: "bk-cal-disabled",
        hidden: "bk-cal-hidden",
        ...classNames,
      }}
      components={{
        Root: CalendarRoot,
        Chevron: CalendarChevron,
        DayButton: CalendarDayButton,
        ...components,
      }}
      {...props}
    />
  );
}

/** Day cell button: plain `<button>`; focus follows the keyboard cursor. */
function CalendarDayButton({
  day,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>): React.JSX.Element {
  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <button
      ref={ref}
      type="button"
      data-day={day.date.toLocaleDateString()}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
