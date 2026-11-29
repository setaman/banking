"use client";

import { Component, useId, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Table as TableIcon } from "lucide-react";

import {
  visualizationSpecSchema,
  type VisualizationSpec,
} from "@/lib/ai/visualization";
import {
  analyseBarSpec,
  buildViewData,
  describeChart,
  describeSpan,
  pieSpecToGroups,
  type BarChartSpec,
  type LineChartSpec,
  type PieChartSpec,
} from "@/lib/ai/visualization-mapper";
import { BarChartView } from "@/components/assistant/charts/bar-chart-view";
import { LineChartView } from "@/components/assistant/charts/line-chart-view";
import { StatCard } from "@/components/assistant/charts/stat-card";
import { TableView } from "@/components/assistant/charts/table-view";
import { Callout } from "@/components/shared/callout";
import { CategoryBar } from "@/components/shared/category-bar";

// ---------------------------------------------------------------------------
// Fallback: "Could not render this chart." plus the data as a list. Never
// crash the message list because of a malformed spec (spec 9.5).
// ---------------------------------------------------------------------------

/** Best-effort list of whatever data a (possibly malformed) spec carries. */
function fallbackItems(raw: unknown): string[] {
  if (typeof raw !== "object" || raw === null) return [];
  const spec = raw as Record<string, unknown>;
  const text = (v: unknown): string =>
    typeof v === "string" || typeof v === "number" ? String(v) : "";
  if (Array.isArray(spec.data)) {
    return spec.data.slice(0, 20).flatMap((d: unknown) => {
      if (typeof d !== "object" || d === null) return [];
      const p = d as Record<string, unknown>;
      const second = p.value2 !== undefined ? ` / ${text(p.value2)}` : "";
      return [`${text(p.label)}: ${text(p.value)}${second}`];
    });
  }
  if (Array.isArray(spec.rows)) {
    return spec.rows
      .slice(0, 20)
      .map((r: unknown) => (Array.isArray(r) ? r.map(text).join(" · ") : ""))
      .filter(Boolean);
  }
  if (typeof spec.value === "string") {
    return [`${text(spec.title)}: ${spec.value}`];
  }
  return [];
}

function VisualizationFallback({ spec }: { spec: unknown }): React.JSX.Element {
  const items = fallbackItems(spec);
  return (
    <div className="bk-viz">
      <Callout tone="warning" title="Could not render this chart." />
      {items.length > 0 ? (
        <ul className="bk-viz-list">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

class VisualizationErrorBoundary extends Component<
  { spec: unknown; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <VisualizationFallback spec={this.props.spec} />;
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Chart figure with the "View data" toggle
// ---------------------------------------------------------------------------

function ChartFigure({
  spec,
}: {
  spec: BarChartSpec | LineChartSpec;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const dataId = useId();
  const analysis = useMemo(
    () => (spec.type === "bar" ? analyseBarSpec(spec) : undefined),
    [spec]
  );
  const view = useMemo(() => buildViewData(spec, analysis), [spec, analysis]);
  const ariaLabel = describeChart(spec, analysis);
  const meta = describeSpan(spec);

  return (
    <figure className="bk-viz">
      {spec.title ? (
        <figcaption className="bk-viz-head">
          <span className="bk-viz-title">{spec.title}</span>
          {meta ? <span className="bk-viz-meta">{meta}</span> : null}
        </figcaption>
      ) : null}
      <div className="bk-viz-chart">
        {spec.type === "bar" && analysis ? (
          <BarChartView spec={spec} analysis={analysis} ariaLabel={ariaLabel} />
        ) : spec.type === "line" ? (
          <LineChartView spec={spec} ariaLabel={ariaLabel} />
        ) : null}
      </div>
      <DataToggle
        open={open}
        onToggle={() => setOpen((v) => !v)}
        controls={dataId}
      />
      <div id={dataId} className="bk-viz-data" hidden={!open}>
        {open ? (
          <TableView
            spec={{ columns: view.columns, rows: view.rows }}
            footer={view.footer}
            caption={`${spec.title ?? "Chart"} data`}
          />
        ) : null}
      </div>
    </figure>
  );
}

function DataToggle({
  open,
  onToggle,
  controls,
}: {
  open: boolean;
  onToggle: () => void;
  controls: string;
}): React.JSX.Element {
  return (
    <div className="bk-viz-actions">
      <button
        type="button"
        className="bk-viz-toggle"
        aria-expanded={open}
        aria-controls={controls}
        onClick={onToggle}
      >
        <TableIcon aria-hidden="true" />
        {open ? "Hide data" : "View data"}
        <ChevronDown className="bk-viz-chev" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Pie specs are never drawn as pies (spec 8.8): a category bar instead. */
function PieAsCategoryBar({ spec }: { spec: PieChartSpec }): React.JSX.Element {
  const groups = useMemo(() => pieSpecToGroups(spec), [spec]);
  const [open, setOpen] = useState(false);
  const dataId = useId();
  const view = useMemo(() => buildViewData(spec), [spec]);

  if (groups.length === 0) return <VisualizationFallback spec={spec} />;
  return (
    <figure className="bk-viz">
      <CategoryBar groups={groups} title={spec.title} />
      <DataToggle
        open={open}
        onToggle={() => setOpen((v) => !v)}
        controls={dataId}
      />
      <div id={dataId} className="bk-viz-data" hidden={!open}>
        {open ? (
          <TableView
            spec={{ columns: view.columns, rows: view.rows }}
            caption={`${spec.title ?? "Breakdown"} data`}
          />
        ) : null}
      </div>
    </figure>
  );
}

function VisualizationContent({
  spec,
}: {
  spec: VisualizationSpec;
}): React.JSX.Element {
  switch (spec.type) {
    case "bar":
    case "line":
      return <ChartFigure spec={spec} />;
    case "pie":
      return <PieAsCategoryBar spec={spec} />;
    case "stat":
      return (
        <div className="bk-viz bk-viz--bare">
          <StatCard spec={spec} />
        </div>
      );
    case "table":
      return (
        <figure className="bk-viz">
          {spec.title ? (
            <figcaption className="bk-viz-head">
              <span className="bk-viz-title">{spec.title}</span>
            </figcaption>
          ) : null}
          <div className="bk-viz-scroll">
            <TableView spec={spec} />
          </div>
        </figure>
      );
    default: {
      const _exhaustive: never = spec;
      void _exhaustive;
      return <VisualizationFallback spec={spec} />;
    }
  }
}

interface VisualizationRendererProps {
  readonly spec: VisualizationSpec;
}

/**
 * Dispatches a `VisualizationSpec` to its renderer (spec 9.5). The spec is
 * re-validated here so a malformed one shows the fallback instead of
 * crashing; an error boundary catches anything thrown while rendering. No
 * entrance animation.
 */
export function VisualizationRenderer({
  spec,
}: VisualizationRendererProps): React.JSX.Element {
  const parsed = useMemo(() => visualizationSpecSchema.safeParse(spec), [spec]);
  if (!parsed.success) return <VisualizationFallback spec={spec} />;
  return (
    <VisualizationErrorBoundary spec={spec}>
      <VisualizationContent spec={parsed.data} />
    </VisualizationErrorBoundary>
  );
}
