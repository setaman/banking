/**
 * Generates `demo-db.json`, the committed, deterministic fixture the engine
 * checks read (instead of the gitignored `data/` folder).
 *
 * Regenerate ONLY when the demo seed (`src/lib/db/seed.ts`) changes on
 * purpose, then re-verify the expected values in the checks:
 *
 *   TZ=UTC npx tsx scripts/checks/fixtures/generate-demo-fixture.ts
 *
 * The reference date is fixed at 2026-11-28 (the checks' TODAY). TZ=UTC keeps
 * the ISO timestamps (`fetchedAt`, `meta`) identical on every machine.
 */

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { generateDemoData } from "@/lib/db/seed";

const db = generateDemoData(new Date(2026, 10, 28));
const out = resolve(process.cwd(), "scripts/checks/fixtures/demo-db.json");
writeFileSync(out, JSON.stringify(db, null, 2) + "\n");
console.log(
  `Wrote ${out}: ${db.transactions.length} transactions, ${db.balances.length} balances`
);
