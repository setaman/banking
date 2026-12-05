"use client";

import type { ReactNode, SVGProps } from "react";

import { cn } from "@/lib/utils";

import { useMeasuredSize, type MeasuredSize } from "./use-measured-size";

interface MeasuredSvgProps {
  readonly children: (size: MeasuredSize) => ReactNode;
  readonly className?: string;
  /** Accessible name. Omit for decorative charts (aria-hidden). */
  readonly ariaLabel?: string;
}

/**
 * Fills its parent (`.bk-chart-fill`) and renders children at the REAL pixel
 * size (width/height = viewBox), never scaled, so 11px text stays 11px.
 */
export function MeasuredSvg({
  children,
  className,
  ariaLabel,
}: MeasuredSvgProps): React.JSX.Element {
  const [ref, size] = useMeasuredSize<HTMLDivElement>();
  return (
    <div ref={ref} className={cn("bk-chart-fill", className)}>
      {size ? (
        <svg
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          role={ariaLabel ? "img" : undefined}
          aria-label={ariaLabel}
          aria-hidden={ariaLabel ? undefined : true}
          focusable="false"
        >
          {children(size)}
        </svg>
      ) : null}
    </div>
  );
}

/** 11px chart text (see `.bk-chart-text` in charts.css). */
export function ChartText({
  className,
  ...props
}: SVGProps<SVGTextElement>): React.JSX.Element {
  return <text className={cn("bk-chart-text", className)} {...props} />;
}

/**
 * Column path with a rounded data end and a square baseline end.
 * `down` grows downward from yTop (negative values). Empty string for h <= 0.
 */
export function barPath(
  x: number,
  yTop: number,
  w: number,
  h: number,
  r: number,
  down = false
): string {
  const rr = Math.min(r, w / 2, Math.abs(h));
  if (h <= 0) return "";
  if (down) {
    const yb = yTop + h;
    return `M${x},${yTop}H${x + w}V${yb - rr}Q${x + w},${yb} ${x + w - rr},${yb}H${x + rr}Q${x},${yb} ${x},${yb - rr}Z`;
  }
  const yB = yTop + h;
  return `M${x},${yB}V${yTop + rr}Q${x},${yTop} ${x + rr},${yTop}H${x + w - rr}Q${x + w},${yTop} ${x + w},${yTop + rr}V${yB}Z`;
}

export interface AvgLineGeometry {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  /** Anchor (text-anchor end) for the "avg" label at the right edge. */
  readonly labelX: number;
  readonly labelY: number;
}

/**
 * Horizontal average line over the plot (prototype `drawAvg`): from the left
 * edge to 2px past the plot, label at the full width's right edge, 4px below
 * the line so the baseline sits on it.
 */
export function avgLine(
  yAvg: number,
  plotWidth: number,
  totalWidth: number
): AvgLineGeometry {
  return {
    x1: 0,
    y1: yAvg,
    x2: plotWidth + 2,
    y2: yAvg,
    labelX: totalWidth,
    labelY: yAvg + 4,
  };
}
