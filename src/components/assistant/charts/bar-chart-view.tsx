"use client";

import { useCallback } from "react";

import { ThemedChart } from "@/components/charts/themed-chart";
import {
  buildBarChartOption,
  type BarAnalysis,
  type BarChartSpec,
} from "@/lib/ai/visualization-mapper";

interface BarChartViewProps {
  readonly spec: BarChartSpec;
  readonly analysis: BarAnalysis;
  readonly ariaLabel: string;
}

/** Column chart of a `bar` spec. Fills its parent (`.bk-viz-chart`). */
export function BarChartView({
  spec,
  analysis,
  ariaLabel,
}: BarChartViewProps): React.JSX.Element {
  const buildOption = useCallback(
    (
      palette: Parameters<typeof buildBarChartOption>[1],
      size: Parameters<typeof buildBarChartOption>[2]
    ) => buildBarChartOption(spec, palette, size, analysis),
    [spec, analysis]
  );
  return <ThemedChart buildOption={buildOption} ariaLabel={ariaLabel} />;
}
