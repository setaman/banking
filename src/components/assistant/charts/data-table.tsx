"use client";

import type { ReactNode } from "react";

import { CompactTable } from "@/components/shared/compact-table";

/**
 * Thin adapter over `CompactTable` that keeps the original `DataTable`
 * exports (used by the Markdown table renderer and the evidence panel), so
 * their imports stay valid. Cells are `ReactNode`s; rows are keyed by index.
 */

export type ColumnAlign = "left" | "center" | "right";

export interface DataTableProps {
  readonly columns: readonly ReactNode[];
  readonly rows: readonly (readonly ReactNode[])[];
  /** Per-column alignment, e.g. derived from a GFM table's separator row. */
  readonly aligns?: readonly (ColumnAlign | null)[];
  /** Caps the number of rendered rows, showing a "Showing N of M" note. */
  readonly maxVisibleRows?: number;
  readonly rowKeyPrefix?: string;
}

interface IndexedRow {
  readonly id: string;
  readonly cells: readonly ReactNode[];
}

export function DataTable({
  columns,
  rows,
  aligns,
  maxVisibleRows,
  rowKeyPrefix = "row",
}: DataTableProps): React.JSX.Element {
  const capped = maxVisibleRows !== undefined && rows.length > maxVisibleRows;
  const visible = capped ? rows.slice(0, maxVisibleRows) : rows;
  const indexed: IndexedRow[] = visible.map((cells, i) => ({
    id: `${rowKeyPrefix}-${i}`,
    cells,
  }));

  return (
    <CompactTable
      columns={columns.map((header, i) => ({
        key: `c${i}`,
        header,
        align: aligns?.[i] === "right" ? ("end" as const) : ("start" as const),
        cell: (row: IndexedRow) => row.cells[i] ?? null,
      }))}
      rows={indexed}
      getRowKey={(row) => row.id}
      caption="Table"
      note={
        capped ? `Showing ${maxVisibleRows} of ${rows.length} rows.` : undefined
      }
    />
  );
}
