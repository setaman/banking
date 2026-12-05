"use server";

import { getTotalBalance } from "./accounts.actions";
import { getTransactions } from "./transactions.actions";
import { buildInsights, type InsightsData } from "@/lib/stats/insights";

/**
 * Computes every Insights card on the server (DESIGN-SYSTEM §9.2). Covers all
 * accounts, internal transfers excluded. Returns plain serialisable data.
 *
 * @returns The `InsightsData` for today's date.
 */
export async function getInsights(): Promise<InsightsData> {
  const [transactions, balance] = await Promise.all([
    getTransactions(undefined, { excludeInternal: true }),
    getTotalBalance(),
  ]);
  return buildInsights({ transactions, balance });
}
