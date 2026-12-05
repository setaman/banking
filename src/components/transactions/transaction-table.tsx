"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CategoryCell,
  DataTable,
  DescriptionCell,
  type DataTableColumn,
  type SortDir,
} from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingRing } from "@/components/shared/loading-ring";
import { Pagination } from "@/components/shared/pagination";
import { Panel } from "@/components/shared/panel";
import type { UnifiedTransaction } from "@/lib/banking/types";
import { formatCurrencySigned, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

import { TransactionList } from "./transaction-list";
import {
  PAGE_SIZE,
  SORT_OPTIONS,
  txCategory,
  type SortDirection,
  type SortField,
} from "./shared";

export interface TransactionTableProps {
  /** Rows of the current page, already sorted. */
  transactions: readonly UnifiedTransaction[];
  /** Number of transactions matching the filters (all pages). */
  filteredCount: number;
  /** Number of transactions before filtering. */
  totalCount: number;
  loading: boolean;
  /** True while at least one filter applies. */
  filtered: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  /** Account id to display name. */
  accountNames: ReadonlyMap<string, string>;
  /** True when more than one account has bookings in the whole result. */
  showAccount: boolean;
  onSort: (field: SortField, dir: SortDirection) => void;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
}

const nf = new Intl.NumberFormat("de-DE");

const SORT_WORDS: Record<SortField, readonly [string, string]> = {
  date: ["oldest first", "newest first"],
  amount: ["smallest first", "largest first"],
  description: ["A to Z", "Z to A"],
  counterparty: ["A to Z", "Z to A"],
  category: ["A to Z", "Z to A"],
  account: ["A to Z", "Z to A"],
};

function sortLabel(field: SortField, dir: SortDirection): string {
  const name = field.charAt(0).toUpperCase() + field.slice(1);
  return `${name}, ${SORT_WORDS[field][dir === "asc" ? 0 : 1]}`;
}

const TABLE_ID = "tx-table";

/**
 * Table card (spec 7.19, 9.3): count and range in the head, the data table or,
 * under 600px of card width, the list with a Sort select, the empty states
 * and the pagination.
 */
export function TransactionTable({
  transactions,
  filteredCount,
  totalCount,
  loading,
  filtered,
  sortField,
  sortDirection,
  page,
  pageCount,
  accountNames,
  showAccount,
  onSort,
  onPageChange,
  onClearFilters,
}: TransactionTableProps): React.JSX.Element {
  const noun = (n: number): string =>
    n === 1 ? "transaction" : "transactions";
  const title = filtered
    ? `${nf.format(filteredCount)} of ${nf.format(totalCount)} ${noun(totalCount)}`
    : `${nf.format(filteredCount)} ${noun(filteredCount)}`;
  const start = (page - 1) * PAGE_SIZE;
  const range =
    filteredCount > 0
      ? `Showing ${start + 1} to ${start + transactions.length}`
      : "";

  const sortValue = `${sortField}:${sortDirection}`;
  const options = SORT_OPTIONS.some((o) => o.value === sortValue)
    ? SORT_OPTIONS
    : [
        ...SORT_OPTIONS,
        {
          value: sortValue,
          field: sortField,
          dir: sortDirection,
          label: sortLabel(sortField, sortDirection),
        },
      ];

  const columns: readonly DataTableColumn<UnifiedTransaction>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      firstDir: "desc",
      width: 120,
      cellClassName: "bk-tx-date",
      cell: (tx) => formatDate(tx.bookingDate),
    },
    {
      key: "description",
      header: "Description",
      sortable: true,
      cell: (tx) => (
        <DescriptionCell primary={tx.description} secondary={tx.counterparty} />
      ),
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      width: 168,
      cell: (tx) => <CategoryCell category={txCategory(tx)} />,
    },
    {
      key: "account",
      header: "Account",
      sortable: true,
      width: 148,
      cellClassName: "bk-tx-account",
      cell: (tx) => (
        <span className="bk-table-ellip">
          {accountNames.get(tx.accountId) ?? "Unknown account"}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      firstDir: "desc",
      align: "end",
      width: 136,
      cell: (tx) => (
        <span className={cn("bk-tx-amt", tx.amount > 0 && "bk-tx-amt--income")}>
          {formatCurrencySigned(tx.amount)}
        </span>
      ),
    },
  ];

  const caption = `Transactions, sorted by ${sortField}, ${
    SORT_WORDS[sortField][sortDirection === "asc" ? 0 : 1]
  }. Page ${page} of ${Math.max(1, pageCount)}.`;

  const handlePage = (next: number): void => {
    onPageChange(next);
    document
      .getElementById(TABLE_ID)
      ?.scrollIntoView({ block: "start", behavior: "auto" });
  };

  return (
    <Panel
      id={TABLE_ID}
      className="bk-tx-card"
      aria-labelledby="tx-table-title"
    >
      <div className="bk-card-head bk-tx-head">
        <h2 id="tx-table-title" className="bk-card-title">
          {loading ? "Transactions" : title}
        </h2>
        {range ? <span className="bk-card-meta">{range}</span> : null}
        {!loading && filteredCount > 0 ? (
          <div className="bk-tx-sort">
            <span id="tx-sort-label">Sort</span>
            <Select
              value={sortValue}
              onValueChange={(v) => {
                const o = options.find((x) => x.value === v);
                if (o) onSort(o.field, o.dir);
              }}
            >
              <SelectTrigger size="sm" aria-labelledby="tx-sort-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {loading ? (
        <p className="bk-tx-loading" role="status">
          <LoadingRing />
          Loading transactions
        </p>
      ) : filteredCount === 0 ? (
        <EmptyState
          level="panel"
          icon={SearchX}
          title="No transactions match these filters"
          description={`Try a longer period or remove a filter. All ${nf.format(totalCount)} ${noun(totalCount)} ${totalCount === 1 ? "is" : "are"} still there.`}
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClearFilters}
            >
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={transactions}
            getRowKey={(tx) => tx.id}
            caption={caption}
            sortKey={sortField}
            sortDir={sortDirection as SortDir}
            onSortChange={(key, dir) => onSort(key as SortField, dir)}
            className="bk-tx-table"
            narrow={
              <TransactionList
                transactions={transactions}
                accountNames={accountNames}
                sortField={sortField}
                showAccount={showAccount}
              />
            }
          />
          <Pagination
            page={page}
            pageCount={pageCount}
            onPageChange={handlePage}
          />
        </>
      )}
      <p className="sr-only" aria-live="polite">
        {loading
          ? ""
          : `${nf.format(filteredCount)} ${noun(filteredCount)} shown`}
      </p>
    </Panel>
  );
}

/** Link-style page empty state shown when no transactions exist at all. */
export function NoTransactionsYet(): React.JSX.Element {
  return (
    <EmptyState
      level="page"
      title="No transactions yet"
      description="Connect your bank and run a sync. Your bookings will show up here."
      action={
        <Button asChild>
          <Link href="/settings">Connect your bank</Link>
        </Button>
      }
    />
  );
}
