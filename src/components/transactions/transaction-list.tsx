import { CategoryIcon } from "@/components/shared/category-marker";
import { formatCurrencySigned, formatDate } from "@/lib/format";
import type { UnifiedTransaction } from "@/lib/banking/types";
import { cn } from "@/lib/utils";

import { txCategory, type SortField } from "./shared";

/** Props for {@link TransactionList}. */
export interface TransactionListProps {
  /** Rows of the current page, already sorted. */
  transactions: readonly UnifiedTransaction[];
  /** Account id to display name. */
  accountNames: ReadonlyMap<string, string>;
  /** Active sort column: day headers only appear while sorted by date. */
  sortField: SortField;
  /** True when more than one account has bookings in the whole result. */
  showAccount: boolean;
}

interface DayGroup {
  date: string;
  net: number;
  rows: UnifiedTransaction[];
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

function Amount({ value }: { value: number }): React.JSX.Element {
  return (
    <span className={cn("bk-txrow-amt", value > 0 && "bk-txrow-amt--income")}>
      {formatCurrencySigned(value)}
    </span>
  );
}

interface RowProps {
  tx: UnifiedTransaction;
  accountNames: ReadonlyMap<string, string>;
  showAccount: boolean;
  showDate: boolean;
}

function Row({
  tx,
  accountNames,
  showAccount,
  showDate,
}: RowProps): React.JSX.Element {
  const category = txCategory(tx);
  const parts = [tx.counterparty];
  if (showAccount) {
    parts.push(accountNames.get(tx.accountId) ?? "Unknown account");
  }
  if (showDate) parts.push(formatDate(tx.bookingDate));
  return (
    <li className="bk-txrow">
      <CategoryIcon category={category} />
      <div className="bk-txrow-main">
        <div className="bk-txrow-l1">
          <span className="bk-txrow-desc">{tx.description}</span>
          <Amount value={tx.amount} />
        </div>
        <div className="bk-txrow-l2">
          <span>{parts.filter(Boolean).join(", ")}</span>
          <span>{category}</span>
        </div>
      </div>
    </li>
  );
}

/**
 * Transactions list for narrow cards (spec 7.32): one row per booking, grouped
 * under day headers while sorted by date. The account shows only when the
 * result spans several accounts; the date only when not sorted by date.
 */
export function TransactionList({
  transactions,
  accountNames,
  sortField,
  showAccount,
}: TransactionListProps): React.JSX.Element {
  const byDay = sortField === "date";

  if (!byDay) {
    return (
      <ul className="bk-txlist">
        {transactions.map((tx) => (
          <Row
            key={tx.id}
            tx={tx}
            accountNames={accountNames}
            showAccount={showAccount}
            showDate
          />
        ))}
      </ul>
    );
  }

  const days: DayGroup[] = [];
  for (const tx of transactions) {
    const last = days[days.length - 1];
    if (last && last.date === tx.bookingDate) {
      last.rows.push(tx);
      last.net += tx.amount;
    } else {
      days.push({ date: tx.bookingDate, net: tx.amount, rows: [tx] });
    }
  }

  return (
    <div className="bk-txlist">
      {days.map((day) => {
        const id = `tx-day-${day.date}`;
        return (
          <section key={day.date} aria-labelledby={id}>
            <h3 id={id} className="bk-txday">
              <span>{formatDate(day.date)}</span>
              <span className="bk-txday-net">
                {formatCurrencySigned(round2(day.net))}
                <span className="sr-only"> net this day</span>
              </span>
            </h3>
            <ul>
              {day.rows.map((tx) => (
                <Row
                  key={tx.id}
                  tx={tx}
                  accountNames={accountNames}
                  showAccount={showAccount}
                  showDate={false}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
