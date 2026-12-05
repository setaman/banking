import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export interface FilterTriggerProps extends Omit<
  React.ComponentPropsWithoutRef<"button">,
  "children"
> {
  /** Filter kind: "Categories", "Accounts", "Period", "Amount". */
  label: string;
  /** Selected count for multi-selects; shown as plain text, never a badge. */
  count?: number;
  /** A filter of this kind applies (border and fill change as a whole). */
  active?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

/**
 * Filter trigger (spec 7.28): bordered button with label, optional count in
 * `--bk-primary` and a chevron. Radix supplies `aria-expanded` and
 * `aria-haspopup` when used as a `PopoverTrigger asChild`.
 */
export function FilterTrigger({
  label,
  count,
  active = false,
  className,
  ref,
  ...rest
}: FilterTriggerProps): React.JSX.Element {
  const hasCount = count !== undefined && count > 0;
  return (
    <button
      ref={ref}
      type="button"
      className={cn("bk-filter-trigger", className)}
      data-active={active ? "" : undefined}
      aria-label={hasCount ? `${label}, ${count} selected` : undefined}
      {...rest}
    >
      {label}
      {hasCount ? (
        <span className="bk-filter-trigger-count">{count}</span>
      ) : null}
      <ChevronDown aria-hidden="true" />
    </button>
  );
}
