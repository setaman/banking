/**
 * The ECharts build used by `ThemedChart`: only the registered parts are
 * bundled. A new series type, component or feature (pie, dataZoom, markArea,
 * labelLayout, ...) must be registered here, otherwise it is silently not
 * drawn.
 */
import { BarChart, LineChart } from "echarts/charts";
import {
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapPiecewiseComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";

// Same order as the full `echarts` bundle: it decides the paint order of
// elements that share a `z`.
echarts.use([
  SVGRenderer,
  LineChart,
  BarChart,
  GridComponent,
  GraphicComponent,
  TooltipComponent,
  MarkLineComponent,
  LegendComponent,
  VisualMapPiecewiseComponent,
]);

export { echarts };
