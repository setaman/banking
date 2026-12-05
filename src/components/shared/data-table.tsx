import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { cn } from "@/lib/utils";

import { CategoryMarker } from "./category-marker";

export type SortDir = "asc" | "desc";

export interface DataTableColumn<T> {
  /** Column id; also the value passed to `onSortChange`. */
  key: string;
  header: React.ReactNode;
  /** Cell content for a row. */
  cell: (row: T) => React.ReactNode;
  /** `end`: right-aligned, tabular, weight 500 (amounts). */
  align?: "start" | "end";
  /** Fixed column width in px (`table-layout: fixed`); omit to share the rest. */
  width?: number;
  /** Header becomes a sort button. */
  sortable?: boolean;
  /** Direction of the first click: dates and amounts `desc`, text `asc` (default). */
  firstDir?: SortDir;
  /** Extra class for the cells (e.g. `bk-table-date`). */
  cellClassName?: string;
}

interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  /** Accessible name (visually hidden caption) when the card head is not enough. */
  caption: string;
  /** Controlled sort state; the page owns it (e.g. in the URL). */
  sortKey?: string;
  sortDir?: SortDir;
  /** Fires with the next sort: a new column starts at its `firstDir`, the active one reverses. */
  onSortChange?: (key: string, dir: SortDir) => void;
  /**
   * Full-width detail under a row (a tinted callout). Return null for none.
   * The owner row drops its divider; neither row hovers.
   */
  renderDetail?: (row: T) => React.ReactNode;
  /**
   * List rows for narrow cards (under 600px of card width). When given, the
   * table is replaced by this content at that width.
   */
  narrow?: React.ReactNode;
  /** Span the card edges. Default true; set false outside a card. */
  bleed?: boolean;
  className?: string;
}

/** The sort the next header click asks for. */
export function nextSort<T>(
  column: DataTableColumn<T>,
  sortKey: string | undefined,
  sortDir: SortDir | undefined
): SortDir {
  if (sortKey === column.key) return sortDir === "asc" ? "desc" : "asc";
  return column.firstDir ?? "asc";
}

/**
 * Data table (spec 7.19): sortable header buttons with `aria-sort`, hover
 * rows, edge bleed, fixed column widths, optional detail rows. Generic over
 * the row type and fully controlled: no URL or storage handling inside.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  sortKey,
  sortDir,
  onSortChange,
  renderDetail,
  narrow,
  bleed = true,
  className,
}: DataTableProps<T>): React.JSX.Element {
  const hasWidths = columns.some((c) => c.width !== undefined);
  return (
    <div
      className={cn(
        "bk-dt",
        bleed && "bk-dt--bleed",
        narrow ? "bk-dt--has-narrow" : undefined,
        className
      )}
    >
      <table className="bk-table bk-dt-table">
        <caption className="sr-only">{caption}</caption>
        {hasWidths ? (
          <colgroup>
            {columns.map((c) => (
              <col
                key={c.key}
                style={c.width !== undefined ? { width: c.width } : undefined}
              />
            ))}
          </colgroup>
        ) : null}
        <thead>
          <tr>
            {columns.map((c) => {
              const active = c.sortable && sortKey === c.key;
              const ariaSort = active
                ? sortDir === "asc"
                  ? "ascending"
                  : "descending"
                : undefined;
              const Icon = !active
                ? ChevronsUpDown
                : sortDir === "asc"
                  ? ArrowUp
                  : ArrowDown;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={ariaSort}
                  data-align={c.align}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      className="bk-table-sort"
                      onClick={() =>
                        onSortChange?.(c.key, nextSort(c, sortKey, sortDir))
                      }
                    >
                      {c.header}
                      <Icon aria-hidden="true" />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const detail = renderDetail?.(row);
            const key = getRowKey(row);
            return (
              <React.Fragment key={key}>
                <tr data-has-detail={detail ? "" : undefined}>
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      data-align={c.align}
                      className={c.cellClassName}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
                {detail ? (
                  <tr className="bk-table-detail">
                    <td colSpan={columns.length}>{detail}</td>
                  </tr>
                ) : null}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
      {narrow ? <div className="bk-dt-narrow">{narrow}</div> : null}
    </div>
  );
}

interface DescriptionCellProps {
  primary: React.ReactNode;
  secondary?: React.ReactNode;
}

/** Description cell: primary line (500) over a 12px muted line, both ellipsised. */
export function DescriptionCell({
  primary,
  secondary,
}: DescriptionCellProps): React.JSX.Element {
  return (
    <div className="bk-table-text">
      <span className="bk-table-ellip bk-table-desc">{primary}</span>
      {secondary ? (
        <span className="bk-table-ellip bk-table-sub">{secondary}</span>
      ) : null}
    </div>
  );
}

/** Category cell: dot marker and the category name. */
export function CategoryCell({
  category,
}: {
  category: string;
}): React.JSX.Element {
  return (
    <span className="bk-table-cat">
      <CategoryMarker category={category} />
      <span className="bk-table-ellip">{category}</span>
    </span>
  );
}
