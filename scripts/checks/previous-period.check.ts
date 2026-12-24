/**
 * Comparison periods of the "vs ..." figures (DESIGN-SYSTEM §5.4).
 * Run: npx tsx scripts/checks/previous-period.check.ts
 * Needs no demo data.
 */

import { previousPeriod } from "@/lib/stats/dashboard";

import { expectEqual, finish } from "./fixture";

const TODAY = "2026-12-24";
const range = (
  from: string,
  to: string,
  today = TODAY,
  rolling = false
): string[] => Object.values(previousPeriod(from, to, today, rolling));

const NOV = ["2026-11-01", "2026-11-30", "vs Nov"];
expectEqual("current month", range("2026-12-01", "2026-12-31"), NOV);
expectEqual("current month to today", range("2026-12-01", TODAY), NOV);
expectEqual("day one", range("2026-12-01", "2026-12-31", "2026-12-01"), NOV);
expectEqual("past month", range("2026-03-01", "2026-03-31"), [
  "2026-02-01",
  "2026-02-28",
  "vs Feb",
]);
expectEqual("January", range("2026-01-01", "2026-01-31"), [
  "2025-12-01",
  "2025-12-31",
  "vs Dec",
]);

const Y2025 = ["2025-01-01", "2025-12-31", "vs 2025"];
expectEqual("current year", range("2026-01-01", "2026-12-31"), Y2025);
expectEqual("current year to today", range("2026-01-01", TODAY), Y2025);
expectEqual(
  "current year in January",
  range("2026-01-01", "2026-12-31", "2026-01-10"),
  Y2025
);
expectEqual("past year", range("2025-01-01", "2025-12-31"), [
  "2024-01-01",
  "2024-12-31",
  "vs 2024",
]);
expectEqual("after leap year", range("2024-01-01", "2024-12-31"), [
  "2023-01-01",
  "2023-12-31",
  "vs 2023",
]);

expectEqual("custom range", range("2026-03-10", "2026-03-19"), [
  "2026-02-28",
  "2026-03-09",
  "vs previous period",
]);
expectEqual("custom from 1 Jan", range("2026-01-01", "2026-03-31"), [
  "2025-10-03",
  "2025-12-31",
  "vs previous period",
]);
expectEqual(
  "last 7 days starting on the 1st",
  range("2026-12-01", "2026-12-08", "2026-12-08", true),
  ["2026-11-23", "2026-11-30", "vs previous period"]
);
expectEqual(
  "last 3 months starting 1 Jan",
  range("2026-01-01", "2026-04-01", "2026-04-01", true),
  ["2025-10-02", "2025-12-31", "vs previous period"]
);

finish("previous-period.check");
