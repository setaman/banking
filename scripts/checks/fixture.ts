/**
 * Shared fixture for engine checks: a frozen demo dataset with TODAY pinned to
 * 2026-11-28, so results do not depend on the clock, the timezone, `data/` or
 * later changes to the demo generator (`src/lib/db/seed.ts`).
 *
 * `fixtures/demo-2026-11-28.json` holds the 298 Girokonto bookings the expected
 * figures were computed from (the old `data/db-demo.json`, recovered from
 * `docs/design/redesign/prototype/transactions.html`), one row per booking:
 * `[bookingDate, amount, description, counterparty, category]`.
 */

import type { UnifiedAccount, UnifiedTransaction } from "@/lib/banking/types";
import { createTransactionId } from "@/lib/banking/utils";
import { isInternalTransfer } from "@/lib/banking/internal-transfer";

import rows from "./fixtures/demo-2026-11-28.json";

export const TODAY = "2026-11-28";

/** Every booking of the dataset, oldest first. */
export const allTransactions: UnifiedTransaction[] = (
  rows as [string, number, string, string, string][]
).map(([date, amount, description, counterparty, category]) => {
  const tx: UnifiedTransaction = {
    id: "",
    accountId: "demo_checking",
    date,
    bookingDate: date,
    amount,
    currency: "EUR",
    description,
    counterparty,
    direction: amount < 0 ? "debit" : "credit",
    category,
  };
  tx.id = createTransactionId(tx);
  return tx;
});

/** Demo transactions without internal transfers. */
export const transactions: UnifiedTransaction[] = allTransactions.filter(
  (tx) => !isInternalTransfer(tx)
);

/**
 * Balances on TODAY. Girokonto is the demo generator's opening 5.200 € plus
 * every booking; the savings account has no bookings.
 */
export const accounts: (Pick<UnifiedAccount, "id" | "name" | "type"> & {
  balance: number;
})[] = [
  {
    id: "demo_checking",
    name: "Girokonto",
    type: "checking",
    balance:
      Math.round(
        allTransactions.reduce((sum, tx) => sum + tx.amount, 5200) * 100
      ) / 100,
  },
  {
    id: "demo_savings",
    name: "Tagesgeldkonto",
    type: "savings",
    balance: 12500,
  },
];

let failures = 0;
let passes = 0;

/** Asserts equality (strict) and prints one line per assertion. */
export function expectEqual<T>(label: string, actual: T, expected: T): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passes++;
    console.log(`PASS ${label}: ${JSON.stringify(actual)}`);
  } else {
    failures++;
    console.log(
      `FAIL ${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`
    );
  }
}

/** Prints the summary and sets the exit code. */
export function finish(name: string): void {
  console.log(`\n${name}: ${passes} passed, ${failures} failed`);
  if (failures > 0) process.exit(1);
}
