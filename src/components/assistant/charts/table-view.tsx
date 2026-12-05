"use client";

import { CompactTable } from "@/components/shared/compact-table";
import type { VisualizationSpec } from "@/lib/ai/visualization";

export type TableSpec = Extract<VisualizationSpec, { type: "table" }>;

/** Rows beyond this are folded behind "Show all N rows". */
const PREVIEW_ROWS = 10;

const NUMERIC = /^[−+-]?[\d.,\s ]+(?:[\s ]?(?:€|%|pp))?$/;

interface TableViewProps {
  readonly spec: {
    readonly columns: readonly string[];
    readonly rows: readonly (readonly string[])[];
    readonly title?: string;
  };
  /** Footer cells aligned with the columns (an Average row). */
  readonly footer?: readonly string[];
  readonly caption?: string;
}

interface Row {
  readonly id: string;
  readonly cells: readonly string[];
}

/**
 * Renders a `table` spec, and the "View data" table of a chart, with the
 * compact table (spec 7.47). A column is right-aligned when every cell in it
 * reads as a number.
 */
export function TableView({
  spec,
  footer,
  caption,
}: TableViewProps): React.JSX.Element {
  const rows: Row[] = spec.rows.map((cells, i) => ({
    id: `r${i}`,
    cells,
  }));
  const columns = spec.columns.map((header, i) => {
    const numeric =
      i > 0 &&
      spec.rows.length > 0 &&
      spec.rows.every((r) => NUMERIC.test((r[i] ?? "").trim()));
    return {
      key: `c${i}`,
      header,
      align: numeric ? ("end" as const) : ("start" as const),
      cell: (row: Row) => row.cells[i] ?? "",
    };
  });
  const footerCells = footer
    ? Object.fromEntries(footer.map((cell, i) => [`c${i}`, cell]))
    : undefined;

  return (
    <CompactTable
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      caption={caption ?? spec.title ?? "Data"}
      footer={footerCells}
      evidence
      previewRows={PREVIEW_ROWS}
      className="bk-viz-ct"
    />
  );
}
