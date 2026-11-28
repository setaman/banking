import { format } from "date-fns";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ShoppingBag,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getAmountColor,
  getCategoryIcon,
  type SortDirection,
  type SortField,
} from "@/components/transactions/shared";
import { categorizeTransaction } from "@/lib/stats/categories";
import type { UnifiedTransaction } from "@/lib/banking/types";
import { formatCurrency } from "@/lib/format";

export interface TransactionTableProps {
  /** Rows of the current page. */
  transactions: UnifiedTransaction[];
  /** Number of transactions matching the filters (all pages). */
  totalCount: number;
  loading: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  currentPage: number;
  totalPages: number;
  activeFilterCount: number;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
}

/**
 * Table card (count + page indicator, sortable headers, rows, loading and
 * empty states) followed by the pagination controls. Renders a fragment so
 * both stay direct children of the page's flex column.
 */
export function TransactionTable({
  transactions,
  totalCount,
  loading,
  sortField,
  sortDirection,
  currentPage,
  totalPages,
  activeFilterCount,
  onSort,
  onPageChange,
  onClearFilters,
}: TransactionTableProps) {
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return (
        <ChevronsUpDown className="ml-1 inline-block h-4 w-4 opacity-30" />
      );
    }
    return sortDirection === "asc" ? (
      <ChevronUp className="ml-1 inline-block h-4 w-4" />
    ) : (
      <ChevronDown className="ml-1 inline-block h-4 w-4" />
    );
  };

  return (
    <>
      {/* Table Card */}
      <Card className="shadow-primary/10 dark:shadow-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>
              {totalCount} Transaction
              {totalCount !== 1 ? "s" : ""}
            </span>
            {totalCount > 0 && (
              <span className="text-muted-foreground text-sm font-normal">
                Page {currentPage} of {totalPages}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <p className="text-muted-foreground">Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2">
              <p className="text-muted-foreground">
                {activeFilterCount > 0
                  ? "No transactions found matching your filters."
                  : "No transactions available."}
              </p>
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={onClearFilters} size="sm">
                  Clear all filters
                </Button>
              )}
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 dark:border-white/5">
                    <TableHead
                      className="hover:bg-accent/50 cursor-pointer select-none"
                      onClick={() => onSort("date")}
                    >
                      Date{getSortIcon("date")}
                    </TableHead>
                    <TableHead
                      className="hover:bg-accent/50 cursor-pointer select-none"
                      onClick={() => onSort("description")}
                    >
                      Description{getSortIcon("description")}
                    </TableHead>
                    <TableHead
                      className="hover:bg-accent/50 cursor-pointer select-none"
                      onClick={() => onSort("category")}
                    >
                      Category{getSortIcon("category")}
                    </TableHead>
                    <TableHead
                      className="hover:bg-accent/50 cursor-pointer text-right select-none"
                      onClick={() => onSort("amount")}
                    >
                      Amount{getSortIcon("amount")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => {
                    const category = categorizeTransaction(tx);

                    return (
                      <TableRow
                        key={tx.id}
                        className="hover:bg-accent/30 border-white/10 transition-colors dark:border-white/5"
                      >
                        <TableCell className="text-sm font-medium whitespace-nowrap">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-help">
                                  {format(
                                    new Date(tx.bookingDate),
                                    "MMM dd, yyyy"
                                  )}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="space-y-1 text-xs">
                                  <div>
                                    <span className="font-semibold">
                                      Booked:
                                    </span>{" "}
                                    {format(
                                      new Date(tx.bookingDate),
                                      "MMM dd, yyyy"
                                    )}
                                  </div>
                                  {(tx.raw as any)?.attributes?.valueDate && (
                                    <div>
                                      <span className="font-semibold">
                                        Executed:
                                      </span>{" "}
                                      {format(
                                        new Date(
                                          (tx.raw as any).attributes.valueDate
                                        ),
                                        "MMM dd, yyyy"
                                      )}
                                    </div>
                                  )}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell className="max-w-md">
                          <div className="flex items-center gap-3">
                            {/* Merchant logo or placeholder */}
                            <div className="bg-muted/50 flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10">
                              {(() => {
                                const merchantLogo = (tx.raw as any)?.attributes
                                  ?.merchant?.logo?.url;
                                return merchantLogo ? (
                                  <img
                                    src={merchantLogo}
                                    alt={tx.counterparty || "Merchant"}
                                    className="h-full w-full object-contain"
                                    onError={(e) => {
                                      // Fallback to placeholder if image fails to load
                                      e.currentTarget.style.display = "none";
                                      const sibling =
                                        e.currentTarget.nextElementSibling;
                                      if (sibling) {
                                        sibling.classList.remove("hidden");
                                      }
                                    }}
                                  />
                                ) : null;
                              })()}
                              <div
                                className={
                                  (tx.raw as any)?.attributes?.merchant?.logo
                                    ?.url
                                    ? "hidden"
                                    : ""
                                }
                              >
                                <ShoppingBag className="text-muted-foreground/50 h-5 w-5" />
                              </div>
                            </div>
                            <div className="flex min-w-0 flex-col gap-0.5">
                              <span className="truncate text-sm font-medium">
                                {tx.description}
                              </span>
                              {tx.counterparty && (
                                <span className="text-muted-foreground truncate text-xs">
                                  {tx.counterparty}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-lg">
                              {getCategoryIcon(category)}
                            </div>
                            <span className="text-sm font-medium">
                              {category}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell
                          className={`text-right text-base font-bold tabular-nums ${getAmountColor(tx.amount)}`}
                        >
                          {formatCurrency(tx.amount)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <span className="text-muted-foreground text-sm">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}
