import { Search, Filter, X } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateRangePicker } from "@/components/dashboard/date-range-picker";
import { CATEGORIES } from "@/lib/stats/categories";
import type { UnifiedAccount } from "@/lib/banking/types";
import { cn } from "@/lib/utils";
import type { DateRange, DateRangePreset } from "@/hooks/use-date-range";

export interface TransactionFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategories: string[];
  onToggleCategory: (category: string) => void;
  accounts: UnifiedAccount[];
  selectedAccounts: string[];
  onToggleAccount: (accountId: string) => void;
  /** Range shown by the date picker. */
  dateRange: DateRange;
  datePreset: DateRangePreset;
  onPresetChange: (preset: DateRangePreset) => void;
  onCustomRangeChange: (range: DateRange) => void;
  /** Applied amount filters (drive the trigger badge). */
  minAmount: number | undefined;
  maxAmount: number | undefined;
  /** In-progress amount inputs inside the popover. */
  minAmountInput: string;
  maxAmountInput: string;
  onMinAmountInputChange: (value: string) => void;
  onMaxAmountInputChange: (value: string) => void;
  onApplyAmount: () => void;
  activeFilterCount: number;
  onClearAll: () => void;
}

/**
 * Filters card: search box plus category, account, date-range and amount-range
 * controls and the "Clear all" button. Purely presentational; all state and
 * URL handling lives in the page.
 */
export function TransactionFilters({
  searchQuery,
  onSearchChange,
  selectedCategories,
  onToggleCategory,
  accounts,
  selectedAccounts,
  onToggleAccount,
  dateRange,
  datePreset,
  onPresetChange,
  onCustomRangeChange,
  minAmount,
  maxAmount,
  minAmountInput,
  maxAmountInput,
  onMinAmountInputChange,
  onMaxAmountInputChange,
  onApplyAmount,
  activeFilterCount,
  onClearAll,
}: TransactionFiltersProps) {
  return (
    <Card className="shadow-primary/10 dark:shadow-primary/5">
      <CardContent className="p-6">
        <div className="flex flex-col gap-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Search by description or counterparty..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter Controls - Desktop: Horizontal, Mobile: Vertical */}
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
            {/* Category Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
                    "bg-card/50 border-white/10 backdrop-blur-xl dark:border-white/5",
                    "hover:bg-card/70 hover:border-primary/20",
                    "transition-all duration-200",
                    selectedCategories.length > 0 && "border-primary/30"
                  )}
                >
                  <Filter className="text-primary mr-2 h-4 w-4" />
                  Categories
                  {selectedCategories.length > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {selectedCategories.length}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className={cn(
                  "w-64 p-4",
                  "bg-card/95 border-white/10 backdrop-blur-xl dark:border-white/5",
                  "shadow-primary/5 shadow-xl"
                )}
                align="start"
              >
                <div className="space-y-2">
                  <div className="mb-3 text-sm font-medium">
                    Filter by Category
                  </div>
                  {CATEGORIES.map((category) => (
                    <div key={category} className="flex items-center space-x-2">
                      <Checkbox
                        id={`category-${category}`}
                        checked={selectedCategories.includes(category)}
                        onCheckedChange={() => onToggleCategory(category)}
                      />
                      <label
                        htmlFor={`category-${category}`}
                        className="flex-1 cursor-pointer text-sm"
                      >
                        {category}
                      </label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Account Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
                    "bg-card/50 border-white/10 backdrop-blur-xl dark:border-white/5",
                    "hover:bg-card/70 hover:border-primary/20",
                    "transition-all duration-200",
                    selectedAccounts.length > 0 && "border-primary/30"
                  )}
                >
                  <Filter className="text-primary mr-2 h-4 w-4" />
                  Accounts
                  {selectedAccounts.length > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {selectedAccounts.length}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className={cn(
                  "w-64 p-4",
                  "bg-card/95 border-white/10 backdrop-blur-xl dark:border-white/5",
                  "shadow-primary/5 shadow-xl"
                )}
                align="start"
              >
                <div className="space-y-2">
                  <div className="mb-3 text-sm font-medium">
                    Filter by Account
                  </div>
                  {accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`account-${account.id}`}
                        checked={selectedAccounts.includes(account.id)}
                        onCheckedChange={() => onToggleAccount(account.id)}
                      />
                      <label
                        htmlFor={`account-${account.id}`}
                        className="flex-1 cursor-pointer text-sm"
                      >
                        {account.name}
                        {account.status === "closed" && (
                          <span className="text-muted-foreground ml-1">
                            (closed)
                          </span>
                        )}
                      </label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Date Range Filter - render the dashboard picker directly (it manages its own popover) */}
            <div>
              <DateRangePicker
                range={dateRange}
                preset={datePreset}
                onPresetChange={onPresetChange}
                onCustomRangeChange={onCustomRangeChange}
              />
            </div>

            {/* Amount Range Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
                    "bg-card/50 border-white/10 backdrop-blur-xl dark:border-white/5",
                    "hover:bg-card/70 hover:border-primary/20",
                    "transition-all duration-200",
                    (minAmount !== undefined || maxAmount !== undefined) &&
                      "border-primary/30"
                  )}
                >
                  <Filter className="text-primary mr-2 h-4 w-4" />
                  Amount Range
                  {(minAmount !== undefined || maxAmount !== undefined) && (
                    <Badge variant="secondary" className="ml-2">
                      {minAmount !== undefined && maxAmount !== undefined
                        ? "2"
                        : "1"}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className={cn(
                  "w-72 p-4",
                  "bg-card/95 border-white/10 backdrop-blur-xl dark:border-white/5",
                  "shadow-primary/5 shadow-xl"
                )}
                align="start"
              >
                <div className="space-y-4">
                  <div className="text-sm font-medium">Amount Range (EUR)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-muted-foreground text-xs">
                        Min Amount
                      </label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={minAmountInput}
                        onChange={(e) => onMinAmountInputChange(e.target.value)}
                        step="0.01"
                        min="0"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-muted-foreground text-xs">
                        Max Amount
                      </label>
                      <Input
                        type="number"
                        placeholder="9999.99"
                        value={maxAmountInput}
                        onChange={(e) => onMaxAmountInputChange(e.target.value)}
                        step="0.01"
                        min="0"
                      />
                    </div>
                  </div>
                  <Button onClick={onApplyAmount} size="sm" className="w-full">
                    Apply
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Clear Filters Button */}
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                onClick={onClearAll}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="mr-2 h-4 w-4" />
                Clear all
                <Badge variant="outline" className="ml-2">
                  {activeFilterCount}
                </Badge>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
