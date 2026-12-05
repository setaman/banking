"use client";

import * as React from "react";
import { Search, X } from "lucide-react";

import { Panel } from "@/components/shared/panel";
import { Input } from "@/components/ui/input";
import type { UnifiedAccount } from "@/lib/banking/types";

import { FilterChips, buildChips } from "./filter-chips";
import {
  AccountPopover,
  AmountPopover,
  CategoryPopover,
  PeriodPopover,
} from "./filter-popovers";
import type { TxFilterState } from "./filter-state";

/** Booking counts shown beside each option (all bookings, not the filtered set). */
export interface TransactionFilterCounts {
  categories: Readonly<Record<string, number>>;
  accounts: Readonly<Record<string, number>>;
}

export interface TransactionFilterBarProps {
  value: TxFilterState;
  counts: TransactionFilterCounts;
  accounts: readonly UnifiedAccount[];
  /** Patch of the changed keys; an `undefined` value removes that filter. */
  onChange: (patch: Partial<TxFilterState>) => void;
  onClearAll: () => void;
}

const SEARCH_DEBOUNCE_MS = 200;

/**
 * Filter bar (spec 7.27): search plus four filter triggers, and a "Filtered by"
 * chip row while at least one filter applies. Purely presentational; the page
 * owns the URL state and receives changes through `onChange`.
 */
export function TransactionFilterBar({
  value,
  counts,
  accounts,
  onChange,
  onClearAll,
}: TransactionFilterBarProps): React.JSX.Element {
  const searchRef = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const [text, setText] = React.useState(value.search);
  const [prevSearch, setPrevSearch] = React.useState(value.search);

  // Follow outside changes (chip removal, Clear all, Back) without fighting typing.
  if (value.search !== prevSearch) {
    setPrevSearch(value.search);
    setText(value.search);
  }

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const changeSearch = (next: string): void => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => onChange({ search: next }),
      SEARCH_DEBOUNCE_MS
    );
  };

  const clearSearch = (): void => {
    clearTimeout(timer.current);
    setText("");
    onChange({ search: "" });
    searchRef.current?.focus();
  };

  const focusSearch = React.useCallback((): void => {
    searchRef.current?.focus();
  }, []);

  const accountName = React.useCallback(
    (id: string): string => accounts.find((a) => a.id === id)?.name ?? id,
    [accounts]
  );
  const chips = React.useMemo(
    () => buildChips(value, accountName),
    [value, accountName]
  );

  return (
    <Panel className="bk-filterbar" aria-label="Filter transactions">
      <div className="bk-filterbar-row">
        <div className="bk-filterbar-search">
          <Search aria-hidden="true" className="bk-filterbar-search-icon" />
          <Input
            ref={searchRef}
            type="search"
            value={text}
            placeholder="Search description or counterparty"
            aria-label="Search description or counterparty"
            autoComplete="off"
            className="pr-9 pl-9 max-sm:h-10"
            onChange={(e) => changeSearch(e.target.value)}
          />
          {text ? (
            <button
              type="button"
              className="bk-filterbar-search-clear"
              aria-label="Clear search"
              onClick={clearSearch}
            >
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="bk-filterbar-triggers">
          <CategoryPopover
            selected={value.categories}
            counts={counts.categories}
            onChange={onChange}
          />
          <AccountPopover
            accounts={accounts}
            selected={value.accounts}
            counts={counts.accounts}
            onChange={onChange}
          />
          <PeriodPopover
            dateFrom={value.dateFrom}
            dateTo={value.dateTo}
            onChange={onChange}
          />
          <AmountPopover
            minAmount={value.minAmount}
            maxAmount={value.maxAmount}
            onChange={onChange}
          />
        </div>
      </div>
      <FilterChips
        chips={chips}
        onChange={onChange}
        onClearAll={onClearAll}
        focusSearch={focusSearch}
      />
    </Panel>
  );
}
