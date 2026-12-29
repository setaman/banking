"use client";

import { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

import { getTransactions } from "@/actions/transactions.actions";
import { getAccounts } from "@/actions/accounts.actions";
import { LoadingRing } from "@/components/shared/loading-ring";
import { PageHeader } from "@/components/shared/page-header";
import {
  parseTxParams,
  serializeFilterPatch,
  countActiveFilters,
  type TxFilterCounts,
  type TxFilterState,
} from "@/components/transactions/filter-state";
import {
  PAGE_SIZE,
  txCategory,
  type SortDirection,
  type SortField,
} from "@/components/transactions/shared";
import { TransactionFilterBar } from "@/components/transactions/transaction-filters";
import { TransactionSummaryStrip } from "@/components/transactions/transaction-summary-strip";
import {
  NoTransactionsYet,
  TransactionTable,
} from "@/components/transactions/transaction-table";
import { useSync } from "@/contexts/sync-context";
import { computeTransactionSummary } from "@/lib/stats/transaction-summary";
import type { UnifiedTransaction, UnifiedAccount } from "@/lib/banking/types";

/** Query params the page owns; clearing filters removes everything but sort. */
const FILTER_PARAMS = [
  "search",
  "categories",
  "accounts",
  "minAmount",
  "maxAmount",
  "dateFrom",
  "dateTo",
  "page",
] as const;

/** True when `tx` passes every filter in `f`. */
function matchesFilter(tx: UnifiedTransaction, f: TxFilterState): boolean {
  const query = f.search.trim().toLowerCase();
  if (
    query &&
    !tx.description.toLowerCase().includes(query) &&
    !tx.counterparty.toLowerCase().includes(query)
  ) {
    return false;
  }
  if (f.categories.length > 0 && !f.categories.includes(txCategory(tx))) {
    return false;
  }
  if (f.accounts.length > 0 && !f.accounts.includes(tx.accountId)) {
    return false;
  }
  const size = Math.abs(tx.amount);
  if (f.minAmount !== undefined && size < f.minAmount) return false;
  if (f.maxAmount !== undefined && size > f.maxAmount) return false;
  if (f.dateFrom && tx.bookingDate < f.dateFrom) return false;
  if (f.dateTo && tx.bookingDate > f.dateTo) return false;
  return true;
}

/**
 * Transactions page body: loads all transactions and accounts (again after a
 * sync, keeping the old rows until the new ones are there), then
 * filters, sorts and paginates them client-side.
 *
 * Filter, sort and page state lives in the URL query string (`search`,
 * `categories`, `accounts`, `minAmount`, `maxAmount`, `dateFrom`, `dateTo`,
 * `sort`, `dir`, `page`), parsed and serialised by `filter-state.ts`. Every
 * filter change resets `page`. The summary is computed from the whole
 * filtered set, not just the current page. Pages hold 50 rows.
 *
 * Wrapped in `Suspense` by the default export because it reads search params.
 */
function TransactionsPageContent(): React.JSX.Element {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [accounts, setAccounts] = useState<UnifiedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const { dataVersion } = useSync();

  const {
    filter,
    sort: sortField,
    dir: sortDirection,
    page: requestedPage,
  } = useMemo(
    () => parseTxParams(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  // Helper function to update URL params (undefined or "" removes a param)
  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });

      const query = params.toString();
      router.push(query ? `?${query}` : "?", { scroll: false });
    },
    [searchParams, router]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadData(): Promise<void> {
      try {
        const [txData, accountData] = await Promise.all([
          getTransactions(),
          getAccounts(),
        ]);
        if (cancelled) return;
        setTransactions(txData);
        setAccounts(accountData);
      } catch (error) {
        console.error("Failed to load transactions:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [dataVersion]);

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name] as const)),
    [accounts]
  );

  // Booking counts over everything, shown next to the filter options
  const counts = useMemo<TxFilterCounts>(() => {
    const categories: Record<string, number> = {};
    const byAccount: Record<string, number> = {};
    for (const tx of transactions) {
      const c = txCategory(tx);
      categories[c] = (categories[c] ?? 0) + 1;
      byAccount[tx.accountId] = (byAccount[tx.accountId] ?? 0) + 1;
    }
    return { categories, accounts: byAccount };
  }, [transactions]);

  const filteredTransactions = useMemo(
    () => transactions.filter((tx) => matchesFilter(tx, filter)),
    [transactions, filter]
  );

  // Summary stats for the whole filtered set, not just the current page
  const summary = useMemo(
    () => computeTransactionSummary(filteredTransactions),
    [filteredTransactions]
  );

  const sortedTransactions = useMemo(() => {
    const sorted = [...filteredTransactions];
    const sign = sortDirection === "asc" ? 1 : -1;

    const keyOf = (tx: UnifiedTransaction): string | number => {
      switch (sortField) {
        case "description":
          return tx.description.toLowerCase();
        case "counterparty":
          return tx.counterparty.toLowerCase();
        case "category":
          return txCategory(tx).toLowerCase();
        case "amount":
          return Math.abs(tx.amount); // by magnitude
        case "account":
          return (accountNames.get(tx.accountId) ?? "").toLowerCase();
        default:
          return tx.bookingDate;
      }
    };

    sorted.sort((a, b) => {
      const x = keyOf(a);
      const y = keyOf(b);
      if (x < y) return -sign;
      if (x > y) return sign;
      return 0;
    });
    return sorted;
  }, [filteredTransactions, sortField, sortDirection, accountNames]);

  const pageCount = Math.max(
    1,
    Math.ceil(sortedTransactions.length / PAGE_SIZE)
  );
  const page = Math.min(requestedPage, pageCount);
  const pageRows = useMemo(
    () => sortedTransactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sortedTransactions, page]
  );

  const showAccount = useMemo(
    () => new Set(filteredTransactions.map((tx) => tx.accountId)).size > 1,
    [filteredTransactions]
  );

  const activeFilterCount = countActiveFilters(filter);

  const handleFilterChange = (patch: Partial<TxFilterState>): void => {
    updateParams(serializeFilterPatch(patch));
  };

  const handleSort = (field: SortField, dir: SortDirection): void => {
    updateParams({ sort: field, dir, page: undefined });
  };

  const handlePageChange = (next: number): void => {
    updateParams({ page: next > 1 ? String(next) : undefined });
  };

  const clearAllFilters = (): void => {
    updateParams(
      Object.fromEntries(FILTER_PARAMS.map((key) => [key, undefined]))
    );
  };

  if (!loading && transactions.length === 0) {
    return (
      <div className="bk-tx-stack">
        <PageHeader title="Transactions" />
        <NoTransactionsYet />
      </div>
    );
  }

  return (
    <div className="bk-tx-stack">
      <PageHeader title="Transactions" />

      <TransactionFilterBar
        value={filter}
        counts={counts}
        accounts={accounts}
        onChange={handleFilterChange}
        onClearAll={clearAllFilters}
      />

      {/* Summary (reflects the whole filtered set, hidden when empty) */}
      {!loading && (
        <TransactionSummaryStrip
          summary={summary}
          selectedCategories={filter.categories}
          onSelectCategories={(categories) =>
            handleFilterChange({ categories })
          }
        />
      )}

      <TransactionTable
        transactions={pageRows}
        filteredCount={sortedTransactions.length}
        totalCount={transactions.length}
        loading={loading}
        filtered={activeFilterCount > 0}
        sortField={sortField}
        sortDirection={sortDirection}
        page={page}
        pageCount={pageCount}
        accountNames={accountNames}
        showAccount={showAccount}
        onSort={handleSort}
        onPageChange={handlePageChange}
        onClearFilters={clearAllFilters}
      />
    </div>
  );
}

export default function TransactionsPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <p className="bk-tx-loading" role="status">
          <LoadingRing />
          Loading transactions
        </p>
      }
    >
      <TransactionsPageContent />
    </Suspense>
  );
}
