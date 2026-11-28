"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  format,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  subYears,
} from "date-fns";

import { getTransactions } from "@/actions/transactions.actions";
import { getAccounts } from "@/actions/accounts.actions";
import type {
  SortDirection,
  SortField,
} from "@/components/transactions/shared";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionSummaryStrip } from "@/components/transactions/transaction-summary-strip";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { categorizeTransaction } from "@/lib/stats/categories";
import { computeTransactionSummary } from "@/lib/stats/transaction-summary";
import type { UnifiedTransaction, UnifiedAccount } from "@/lib/banking/types";
import type { DateRange, DateRangePreset } from "@/hooks/use-date-range";

/**
 * Transactions page body: loads all transactions and accounts once, then
 * filters, sorts and paginates them client-side.
 *
 * Filter, sort and page state lives in the URL query string (`search`,
 * `categories`, `accounts`, `minAmount`, `maxAmount`, `dateFrom`, `dateTo`,
 * `sort`, `dir`, `page`). Filtering (search on description/counterparty,
 * derived category, account, absolute amount range, booking date range)
 * produces the filtered set; that set is sorted (default: date, descending)
 * and then sliced into pages of 50. The summary strip is computed from the
 * whole filtered set, not just the current page.
 *
 * Wrapped in `Suspense` by the default export because it reads search params.
 */
function TransactionsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [accounts, setAccounts] = useState<UnifiedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const itemsPerPage = 50;

  // add local preset state for the DateRangePicker
  const [pickerPreset, setPickerPreset] = useState<DateRangePreset>(
    // default to custom if URL already has dateFrom/dateTo, otherwise allTime (unset)
    searchParams.get("dateFrom") || searchParams.get("dateTo")
      ? "custom"
      : "allTime"
  );

  // URL-based state
  const searchQuery = searchParams.get("search") || "";
  const currentPage = parseInt(searchParams.get("page") || "1", 10);
  const sortField = (searchParams.get("sort") as SortField) || "date";
  const sortDirection = (searchParams.get("dir") as SortDirection) || "desc";
  const selectedCategories = useMemo(
    () => searchParams.get("categories")?.split(",").filter(Boolean) || [],
    [searchParams]
  );
  const selectedAccounts = useMemo(
    () => searchParams.get("accounts")?.split(",").filter(Boolean) || [],
    [searchParams]
  );
  const minAmount = searchParams.get("minAmount")
    ? parseFloat(searchParams.get("minAmount")!)
    : undefined;
  const maxAmount = searchParams.get("maxAmount")
    ? parseFloat(searchParams.get("maxAmount")!)
    : undefined;
  const dateFrom = searchParams.get("dateFrom") || undefined;
  const dateTo = searchParams.get("dateTo") || undefined;

  // Local state for filter inputs
  const [minAmountInput, setMinAmountInput] = useState(
    minAmount?.toString() || ""
  );
  const [maxAmountInput, setMaxAmountInput] = useState(
    maxAmount?.toString() || ""
  );

  // Helper function to update URL params
  const updateParams = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === "" || value === null) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    router.push(`?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [txData, accountData] = await Promise.all([
          getTransactions(),
          getAccounts(),
        ]);
        setTransactions(txData);
        setAccounts(accountData);
      } catch (error) {
        console.error("Failed to load transactions:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Create account lookup map
  const accountMap = useMemo(() => {
    const map = new Map<string, UnifiedAccount>();
    accounts.forEach((acc) => map.set(acc.id, acc));
    return map;
  }, [accounts]);

  // Filter transactions based on all filters
  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Search query filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (tx) =>
          tx.description.toLowerCase().includes(query) ||
          tx.counterparty.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((tx) => {
        const category = categorizeTransaction(tx);
        return selectedCategories.includes(category);
      });
    }

    // Account filter
    if (selectedAccounts.length > 0) {
      filtered = filtered.filter((tx) =>
        selectedAccounts.includes(tx.accountId)
      );
    }

    // Amount range filter
    if (minAmount !== undefined) {
      filtered = filtered.filter((tx) => Math.abs(tx.amount) >= minAmount);
    }
    if (maxAmount !== undefined) {
      filtered = filtered.filter((tx) => Math.abs(tx.amount) <= maxAmount);
    }

    // Date range filter
    if (dateFrom) {
      filtered = filtered.filter((tx) => tx.bookingDate >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((tx) => tx.bookingDate <= dateTo);
    }

    return filtered;
  }, [
    transactions,
    searchQuery,
    selectedCategories,
    selectedAccounts,
    minAmount,
    maxAmount,
    dateFrom,
    dateTo,
  ]);

  // Summary stats for the filtered (not just the current page's) transactions
  const summary = useMemo(
    () => computeTransactionSummary(filteredTransactions),
    [filteredTransactions]
  );

  // Sort transactions
  const sortedTransactions = useMemo(() => {
    const sorted = [...filteredTransactions];

    sorted.sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortField) {
        case "date":
          aValue = a.bookingDate;
          bValue = b.bookingDate;
          break;
        case "description":
          aValue = a.description.toLowerCase();
          bValue = b.description.toLowerCase();
          break;
        case "counterparty":
          aValue = a.counterparty.toLowerCase();
          bValue = b.counterparty.toLowerCase();
          break;
        case "category":
          aValue = categorizeTransaction(a).toLowerCase();
          bValue = categorizeTransaction(b).toLowerCase();
          break;
        case "amount":
          aValue = Math.abs(a.amount);
          bValue = Math.abs(b.amount);
          break;
        case "account":
          aValue = accountMap.get(a.accountId)?.name.toLowerCase() || "";
          bValue = accountMap.get(b.accountId)?.name.toLowerCase() || "";
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [filteredTransactions, sortField, sortDirection, accountMap]);

  // Paginate transactions
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return sortedTransactions.slice(startIndex, endIndex);
  }, [sortedTransactions, currentPage]);

  const totalPages = Math.ceil(sortedTransactions.length / itemsPerPage);

  const handleSort = (field: SortField) => {
    const newDirection =
      sortField === field ? (sortDirection === "asc" ? "desc" : "asc") : "desc";
    updateParams({
      sort: field,
      dir: newDirection,
      page: "1",
    });
  };

  const handlePageChange = (page: number) => {
    updateParams({ page: page.toString() });
  };

  const handleSearchChange = (value: string) => {
    updateParams({
      search: value,
      page: "1",
    });
  };

  const toggleCategory = (category: string) => {
    const newCategories = selectedCategories.includes(category)
      ? selectedCategories.filter((c) => c !== category)
      : [...selectedCategories, category];

    updateParams({
      categories: newCategories.join(","),
      page: "1",
    });
  };

  const toggleAccount = (accountId: string) => {
    const newAccounts = selectedAccounts.includes(accountId)
      ? selectedAccounts.filter((a) => a !== accountId)
      : [...selectedAccounts, accountId];

    updateParams({
      accounts: newAccounts.join(","),
      page: "1",
    });
  };

  const handleAmountFilterApply = () => {
    updateParams({
      minAmount: minAmountInput || undefined,
      maxAmount: maxAmountInput || undefined,
      page: "1",
    });
  };

  const handleDateRangeChange = (
    from: Date | undefined,
    to: Date | undefined
  ) => {
    updateParams({
      dateFrom: from ? format(from, "yyyy-MM-dd") : undefined,
      dateTo: to ? format(to, "yyyy-MM-dd") : undefined,
      page: "1",
    });
  };

  const clearAllFilters = () => {
    setMinAmountInput("");
    setMaxAmountInput("");
    setPickerPreset("allTime");
    router.push("/transactions");
  };

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery) count++;
    if (selectedCategories.length > 0) count++;
    if (selectedAccounts.length > 0) count++;
    if (minAmount !== undefined || maxAmount !== undefined) count++;
    if (dateFrom || dateTo) count++;
    return count;
  }, [
    searchQuery,
    selectedCategories,
    selectedAccounts,
    minAmount,
    maxAmount,
    dateFrom,
    dateTo,
  ]);

  // NOTE: we intentionally avoid forcing pickerPreset from URL on every searchParams change
  // Initial state is already derived from search params; when the user picks a preset we set
  // the local pickerPreset and update the URL. When clearing filters we reset to the default.

  // Compute the range to pass into the DateRangePicker: prefer URL values, otherwise derive from the selected preset
  const pickerRange = useMemo(() => {
    if (dateFrom || dateTo) {
      return {
        from: dateFrom ? new Date(dateFrom) : new Date(),
        to: dateTo ? new Date(dateTo) : new Date(),
      };
    }

    const now = new Date();
    switch (pickerPreset) {
      case "last7days":
        return { from: subDays(now, 7), to: now };
      case "last30days":
        return { from: subDays(now, 30), to: now };
      case "thisMonth":
        return { from: startOfMonth(now), to: endOfMonth(now) };
      case "lastMonth": {
        const lastMonth = subMonths(now, 1);
        return { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
      }
      case "thisYear":
        return { from: startOfYear(now), to: endOfYear(now) };
      case "lastYear": {
        const lastYear = subYears(now, 1);
        return { from: startOfYear(lastYear), to: endOfYear(lastYear) };
      }
      case "allTime":
        // 'All Time' represents no active date filter; DateRangePicker shows the preset label
        return { from: now, to: now };
      default:
        // If no preset chosen, default to a neutral same-day range (picker will show preset label if not custom)
        return { from: now, to: now };
    }
  }, [dateFrom, dateTo, pickerPreset]);

  // localRange mirrors pickerRange but updates immediately when user picks a preset/custom range
  const [localRange, setLocalRange] = useState(pickerRange);

  // sync localRange whenever derived pickerRange changes (e.g., after navigation completes)
  useEffect(() => {
    setLocalRange(pickerRange);
  }, [pickerRange.from.getTime(), pickerRange.to.getTime()]);

  // Map preset -> actual from/to dates and update URL
  const handlePresetChange = (preset: DateRangePreset) => {
    const now = new Date();
    let from: Date | undefined = undefined;
    let to: Date | undefined = undefined;

    switch (preset) {
      case "last7days":
        from = subDays(now, 7);
        to = now;
        break;
      case "last30days":
        from = subDays(now, 30);
        to = now;
        break;
      case "thisMonth":
        from = startOfMonth(now);
        to = endOfMonth(now);
        break;
      case "lastMonth": {
        const lastMonth = subMonths(now, 1);
        from = startOfMonth(lastMonth);
        to = endOfMonth(lastMonth);
        break;
      }
      case "thisYear":
        from = startOfYear(now);
        to = endOfYear(now);
        break;
      case "lastYear": {
        const lastYear = subYears(now, 1);
        from = startOfYear(lastYear);
        to = endOfYear(lastYear);
        break;
      }
      case "allTime":
        // 'All Time' should clear the date filters (no dateFrom/dateTo in URL)
        from = undefined;
        to = undefined;
        break;
      default:
        from = undefined;
        to = undefined;
    }

    // update local picker preset so the picker shows the selected preset label
    setPickerPreset(preset);
    // update localRange immediately so the picker updates without waiting for router push
    setLocalRange({ from: from || new Date(), to: to || new Date() });

    handleDateRangeChange(from, to);
  };

  const handleCustomRangeChange = (range: DateRange) => {
    // update localRange immediately and mark as custom
    setLocalRange({
      from: range.from || new Date(),
      to: range.to || new Date(),
    });
    setPickerPreset("custom");
    handleDateRangeChange(range.from, range.to);
    // Do not close anything here; the picker keeps the popover open for adjustments
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-glow text-4xl font-bold tracking-tight">
          <span className="from-foreground to-foreground/50 bg-gradient-to-r bg-clip-text text-transparent">
            Transactions
          </span>
        </h1>
        <p className="text-muted-foreground">
          View and search all your banking transactions
        </p>
      </div>

      {/* Filters Section */}
      <TransactionFilters
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedCategories={selectedCategories}
        onToggleCategory={toggleCategory}
        accounts={accounts}
        selectedAccounts={selectedAccounts}
        onToggleAccount={toggleAccount}
        dateRange={localRange}
        datePreset={pickerPreset}
        onPresetChange={handlePresetChange}
        onCustomRangeChange={handleCustomRangeChange}
        minAmount={minAmount}
        maxAmount={maxAmount}
        minAmountInput={minAmountInput}
        maxAmountInput={maxAmountInput}
        onMinAmountInputChange={setMinAmountInput}
        onMaxAmountInputChange={setMaxAmountInput}
        onApplyAmount={handleAmountFilterApply}
        activeFilterCount={activeFilterCount}
        onClearAll={clearAllFilters}
      />

      {/* Summary Strip (reflects the currently filtered transactions) */}
      {!loading && <TransactionSummaryStrip summary={summary} />}

      {/* Table Card + Pagination */}
      <TransactionTable
        transactions={paginatedTransactions}
        totalCount={filteredTransactions.length}
        loading={loading}
        sortField={sortField}
        sortDirection={sortDirection}
        currentPage={currentPage}
        totalPages={totalPages}
        activeFilterCount={activeFilterCount}
        onSort={handleSort}
        onPageChange={handlePageChange}
        onClearFilters={clearAllFilters}
      />
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="border-primary/30 border-t-primary h-12 w-12 animate-spin rounded-full border-4" />
        </div>
      }
    >
      <TransactionsPageContent />
    </Suspense>
  );
}
