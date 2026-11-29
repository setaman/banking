/**
 * Shared fixture for engine checks: loads the demo transactions
 * (`data/db-demo.json`, falling back to `src/lib/db/seed.ts`), drops internal
 * transfers and pins TODAY to 2026-11-28.
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { UnifiedTransaction } from "@/lib/banking/types";
import { isInternalTransfer } from "@/lib/banking/internal-transfer";
import { generateDemoData } from "@/lib/db/seed";

export const TODAY = "2026-11-28";

function loadRaw(): UnifiedTransaction[] {
  const file = resolve(process.cwd(), "data/db-demo.json");
  if (existsSync(file)) {
    const db = JSON.parse(readFileSync(file, "utf8")) as {
      transactions: UnifiedTransaction[];
    };
    return db.transactions;
  }
  return generateDemoData().transactions as UnifiedTransaction[];
}

/** Demo transactions without internal transfers. */
export const transactions: UnifiedTransaction[] = loadRaw().filter(
  (tx) => !isInternalTransfer(tx)
);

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
