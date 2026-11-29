import { categorizeTransaction } from "@/lib/stats/categories";
import type { UnifiedTransaction } from "@/lib/banking/types";

/** Columns the transactions table can be sorted by (the `sort` query param). */
export type SortField =
  | "date"
  | "description"
  | "counterparty"
  | "category"
  | "amount"
  | "account";

/** Sort direction (the `dir` query param). */
export type SortDirection = "asc" | "desc";

/** Rows per page of the transactions list. */
export const PAGE_SIZE = 50;

/** Options of the "Sort" select shown when the table becomes a list. */
export const SORT_OPTIONS: readonly {
  value: string;
  field: SortField;
  dir: SortDirection;
  label: string;
}[] = [
  {
    value: "date:desc",
    field: "date",
    dir: "desc",
    label: "Date, newest first",
  },
  { value: "date:asc", field: "date", dir: "asc", label: "Date, oldest first" },
  {
    value: "amount:desc",
    field: "amount",
    dir: "desc",
    label: "Amount, largest first",
  },
  {
    value: "amount:asc",
    field: "amount",
    dir: "asc",
    label: "Amount, smallest first",
  },
  {
    value: "description:asc",
    field: "description",
    dir: "asc",
    label: "Description, A to Z",
  },
  {
    value: "category:asc",
    field: "category",
    dir: "asc",
    label: "Category, A to Z",
  },
  {
    value: "account:asc",
    field: "account",
    dir: "asc",
    label: "Account, A to Z",
  },
];

/** Category of a transaction, the same derivation the summary and counts use. */
export function txCategory(tx: UnifiedTransaction): string {
  return tx.category ?? categorizeTransaction(tx);
}
