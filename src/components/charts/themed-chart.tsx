"use client";

import { useEffect, useMemo, useRef } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";
import type { EChartsOption } from "echarts";

import { useChartTheme, type ChartPalette } from "@/lib/chart-theme";

import { echarts } from "./echarts";
import { useMeasuredSize, type MeasuredSize } from "./use-measured-size";

interface ThemedChartProps {
  /** Called again whenever the theme or the measured size changes. */
  readonly buildOption: (
    palette: ChartPalette,
    size: MeasuredSize
  ) => EChartsOption;
  readonly onEvents?: Record<string, (params: unknown) => void>;
  readonly ariaLabel: string;
  readonly minHeight?: number;
  readonly className?: string;
}

interface ChartCanvasProps {
  readonly option: EChartsOption;
  readonly onEvents?: Record<string, (params: unknown) => void>;
}

/**
 * Mounted only once a size is known, so `chartRef` is set when the guard
 * effect runs.
 */
function ChartCanvas({
  option,
  onEvents,
}: ChartCanvasProps): React.JSX.Element {
  const chartRef = useRef<ReactEChartsCore | null>(null);

  // Dispose the ECharts instance on unmount. Capture `chartRef.current` at
  // effect-setup time (not inside the cleanup closure) and guard with
  // `isDisposed()` inside a try/catch: React Strict Mode's mount/unmount
  // double-invoke can otherwise crash on a second dispose of an already-gone
  // instance (same guard as `bar-chart-view.tsx` / `comparison-chart.tsx`).
  useEffect(() => {
    const chartNode = chartRef.current;
    return () => {
      try {
        const instance = chartNode?.getEchartsInstance();
        if (instance && !instance.isDisposed()) {
          instance.dispose();
        }
      } catch {
        // Instance already disposed: nothing to clean up.
      }
    };
  }, []);

  return (
    <ReactEChartsCore
      ref={chartRef}
      echarts={echarts}
      option={option}
      onEvents={onEvents}
      style={{ height: "100%", width: "100%" }}
      opts={{ renderer: "svg" }}
      notMerge
      lazyUpdate
    />
  );
}

/**
 * ECharts wrapper: SVG renderer, themed palette, measured size, dispose
 * guard. Fills its parent (`.bk-chart-fill`, min 220px).
 */
export function ThemedChart({
  buildOption,
  onEvents,
  ariaLabel,
  minHeight,
  className,
}: ThemedChartProps): React.JSX.Element {
  const { palette } = useChartTheme();
  const [ref, size] = useMeasuredSize<HTMLDivElement>();
  const option = useMemo(
    () => (size ? buildOption(palette, size) : null),
    [buildOption, palette, size]
  );

  return (
    <div
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      className={className ? `bk-chart-fill ${className}` : "bk-chart-fill"}
      style={minHeight ? { minHeight } : undefined}
    >
      {option ? <ChartCanvas option={option} onEvents={onEvents} /> : null}
    </div>
  );
}
