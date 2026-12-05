"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { useMeasuredSize, type MeasuredSize } from "../use-measured-size";

export type MiniVariant = "slot" | "avg" | "hero";

interface MiniSvgProps {
  /** `slot` = 64px stat slot, `avg` = 84px average chart, `hero` = fills the hero's right side. */
  readonly variant: MiniVariant;
  readonly children: (size: MeasuredSize) => ReactNode;
  /** Short text alternative for the whole graphic. */
  readonly ariaLabel: string;
  readonly className?: string;
}

/**
 * Wrapper for the dashboard mini graphics. Measures its box and draws the SVG
 * at that real pixel size (width/height = viewBox), so 11px text stays 11px.
 * Unlike `MeasuredSvg` it has no 220px minimum height: the variant sets the
 * height (see `.bk-mini--*` in mini-charts.css).
 */
export function MiniSvg({
  variant,
  children,
  ariaLabel,
  className,
}: MiniSvgProps): React.JSX.Element {
  const [ref, size] = useMeasuredSize<HTMLDivElement>();
  return (
    <div ref={ref} className={cn("bk-mini", `bk-mini--${variant}`, className)}>
      {size ? (
        <svg
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          role="img"
          aria-label={ariaLabel}
          focusable="false"
        >
          {children(size)}
        </svg>
      ) : null}
    </div>
  );
}

/** Tone of a mini graphic; maps to `--bk-income`, `--bk-spend`, `--bk-net`. */
export type MiniTone = "income" | "spend" | "net";
