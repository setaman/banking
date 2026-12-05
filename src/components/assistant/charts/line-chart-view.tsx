"use client";

import { useCallback } from "react";

import { ThemedChart } from "@/components/charts/themed-chart";
import {
  buildLineChartOption,
  type LineChartSpec,
} from "@/lib/ai/visualization-mapper";

interface LineChartViewProps {
  readonly spec: LineChartSpec;
  readonly ariaLabel: string;
}

/** Line chart of a `line` spec. Fills its parent (`.bk-viz-chart`). */
export function LineChartView({
  spec,
  ariaLabel,
}: LineChartViewProps): React.JSX.Element {
  const buildOption = useCallback(
    (
      palette: Parameters<typeof buildLineChartOption>[1],
      size: Parameters<typeof buildLineChartOption>[2]
    ) => buildLineChartOption(spec, palette, size),
    [spec]
  );
  return <ThemedChart buildOption={buildOption} ariaLabel={ariaLabel} />;
}
