"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CompactColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** `end`: right-aligned, tabular, weight 500 (signed amounts). */
  align?: "start" | "end";
  /** Income amounts (positive colour), per row. Only for `end` columns. */
  tone?: (row: T) => "income" | undefined;
  /** Hidden in a narrow container; its value moves into `foldedLine`. */
  secondary?: boolean;
}

interface CompactTableProps<T> {
  columns: readonly CompactColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  /** Accessible name when the table has no visible title. */
  caption: string;
  /**
   * Muted second line of the first cell, shown only when the container is
   * narrow ("17 Oct 2026, Transport"). Put the values of `secondary` columns here.
   */
  foldedLine?: (row: T) => React.ReactNode;
  /** Narrow threshold: 480px (default) or 500px (Insights cards). */
  foldAt?: 480 | 500;
  /** Footer row (e.g. Average): content per column key. */
  footer?: Readonly<Record<string, React.ReactNode>>;
  /**
   * Evidence mode: shows the first `previewRows` rows and a primary text
   * button "Show all N rows". Omit to show every row.
   */
  evidence?: boolean;
  previewRows?: number;
  /** Truncation note under the table; pass an info `Callout`. */
  note?: React.ReactNode;
  className?: string;
}

/**
 * Compact in-card table (spec 7.47): no hover, no box, first and last cells
 * flush with the content edge. Folds secondary columns by container width.
 */
export function CompactTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  foldedLine,
  foldAt = 480,
  footer,
  evidence = false,
  previewRows = 5,
  note,
  className,
}: CompactTableProps<T>): React.JSX.Element {
  const [expanded, setExpanded] = React.useState(false);
  const capped = evidence && !expanded && rows.length > previewRows;
  const shown = capped ? rows.slice(0, previewRows) : rows;
  const firstKey = columns[0]?.key;

  return (
    <div
      className={cn("bk-ct", foldAt === 500 && "bk-ct--fold-500", className)}
    >
      <table className="bk-table--compact">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                data-align={c.align}
                className={c.secondary ? "bk-col-secondary" : undefined}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((c) => (
                <td
                  key={c.key}
                  data-align={c.align}
                  data-tone={c.tone?.(row)}
                  className={c.secondary ? "bk-col-secondary" : undefined}
                >
                  {c.key === firstKey && foldedLine ? (
                    <>
                      {c.cell(row)}
                      <span className="bk-ct-fold">{foldedLine(row)}</span>
                    </>
                  ) : (
                    c.cell(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer ? (
          <tfoot>
            <tr>
              {columns.map((c) => (
                <td
                  key={c.key}
                  data-align={c.align}
                  className={c.secondary ? "bk-col-secondary" : undefined}
                >
                  {footer[c.key]}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
      {capped ? (
        <Button
          type="button"
          variant="text"
          size="text"
          className="bk-ct-more"
          onClick={() => setExpanded(true)}
        >
          Show all {rows.length} rows
        </Button>
      ) : null}
      {note ? <div className="bk-ct-note">{note}</div> : null}
    </div>
  );
}
