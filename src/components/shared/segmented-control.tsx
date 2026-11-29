"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** Provide one of the two: the group needs an accessible name. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Stretch to the full width with equal segments. */
  block?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Segmented control (spec 7.12) as a radiogroup with a roving tab stop.
 * Arrow keys move and select, Home/End jump to the first/last option.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  block,
  disabled,
  className,
  ...aria
}: SegmentedControlProps<T>): React.ReactElement {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const isEnabled = (i: number): boolean => !disabled && !options[i]?.disabled;
  const enabledIndexes = options.map((_, i) => i).filter(isEnabled);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const tabStop =
    selectedIndex >= 0 && isEnabled(selectedIndex)
      ? selectedIndex
      : (enabledIndexes[0] ?? -1);

  const move = (from: number, step: 1 | -1 | "first" | "last"): void => {
    if (enabledIndexes.length === 0) return;
    let target: number;
    if (step === "first") target = enabledIndexes[0];
    else if (step === "last")
      target = enabledIndexes[enabledIndexes.length - 1];
    else {
      const pos = enabledIndexes.indexOf(from);
      const nextPos =
        (pos + step + enabledIndexes.length) % enabledIndexes.length;
      target = enabledIndexes[nextPos];
    }
    refs.current[target]?.focus();
    onValueChange(options[target].value);
  };

  const onKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ): void => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        move(index, 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        move(index, -1);
        break;
      case "Home":
        e.preventDefault();
        move(index, "first");
        break;
      case "End":
        e.preventDefault();
        move(index, "last");
        break;
    }
  };

  return (
    <div
      role="radiogroup"
      className={cn("bk-segmented", block && "bk-segmented--block", className)}
      {...aria}
    >
      {options.map((option, i) => (
        <button
          key={option.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={i === tabStop ? 0 : -1}
          disabled={!isEnabled(i)}
          className="bk-segmented-btn"
          onClick={() => onValueChange(option.value)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
