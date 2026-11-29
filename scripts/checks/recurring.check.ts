/**
 * W06 recurring check. Run: npx --yes tsx scripts/checks/recurring.check.ts
 * Regular payments over the complete months Jun..Oct 2026 (figures.md).
 */

import { detectRecurring } from "@/lib/stats/categories";

import { expectEqual, finish, transactions } from "./fixture";

// Callers pass the full history (as the Insights page does).
const inWindow = transactions.filter(
  (t) => t.bookingDate >= "2026-06-01" && t.bookingDate <= "2026-10-31"
);

const expenses = detectRecurring(inWindow, { kind: "expense" });
const income = detectRecurring(inWindow, { kind: "income" });
for (const g of expenses)
  console.log(
    g.counterparty.padEnd(28),
    g.monthlyAmount.toFixed(2).padStart(8),
    g.occurrences,
    g.isFixed ? "fixed" : "variable"
  );

const total = expenses.reduce((s, g) => s + g.monthlyAmount, 0);
// figures.md lists 11 groups because REWE appears as two amount clusters;
// spec 13.3 merges by payee, so the engine yields 10 rows (same 1.582,98 total).
expectEqual("expense groups (REWE merged)", expenses.length, 10);
expectEqual("monthly total", Math.round(total * 100) / 100, 1582.98);
expectEqual(
  "largest first",
  expenses.every(
    (g, i) => i === 0 || expenses[i - 1].monthlyAmount >= g.monthlyAmount
  ),
  true
);
const keys = expenses.map((g) => g.counterparty.trim().toLowerCase());
expectEqual("one row per payee", new Set(keys).size, keys.length);
expectEqual("fixed groups", expenses.filter((g) => g.isFixed).length, 8);
expectEqual(
  "TechCorp not in expenses",
  keys.some((k) => k.includes("techcorp")),
  false
);
expectEqual(
  "TechCorp in income",
  income.map((g) => g.counterparty).filter((c) => /techcorp/i.test(c)).length,
  1
);
const tc = income.find((g) => /techcorp/i.test(g.counterparty));
expectEqual("TechCorp occurrences", tc?.occurrences, 5);
expectEqual(
  "TechCorp monthly",
  tc ? Math.round(tc.monthlyAmount * 100) / 100 : null,
  4070.34
);
expectEqual(
  "TechCorp interval 31",
  tc ? Math.round(tc.averageInterval) : null,
  31
);

// Old callers (no options) keep working: expenses only.
expectEqual(
  "default kind is expense",
  detectRecurring(inWindow).length,
  expenses.length
);

finish("recurring");
