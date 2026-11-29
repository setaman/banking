import { tool } from "ai";
import { z } from "zod";

import { getTransactions } from "@/actions/transactions.actions";
import { calculateExpenseVolatility } from "@/lib/stats/calculations";
import { formatMonthSpan } from "@/lib/stats/complete-months";

import { isoDateParam, round2 } from "./shared";

const paramsSchema = z.object({
  startDate: isoDateParam(
    "Inclusive start date (YYYY-MM-DD). Ignored: figures always use the last complete months of the full history."
  ).optional(),
  endDate: isoDateParam(
    "Inclusive end date (YYYY-MM-DD). Ignored: figures always use the last complete months of the full history."
  ).optional(),
});

export interface GetExpenseVolatilityResult {
  readonly standardDeviation: number;
  readonly mean: number;
  readonly coefficient: number;
  /** Complete months used (`YYYY-MM`). */
  readonly monthsUsed: readonly string[];
  /** "Jun to Oct 2026". */
  readonly span: string;
}

export const getExpenseVolatilityTool = tool({
  description:
    "Measures how much monthly expenses fluctuate: standard deviation and mean of monthly expenses (EUR), and the coefficient of variation (standard deviation / mean — higher means less predictable spending). Use this to answer 'how consistent is my spending' style questions.",
  inputSchema: paramsSchema,
  execute: async ({
    startDate,
    endDate,
  }): Promise<GetExpenseVolatilityResult> => {
    // Complete-months figures need the whole history: the calculation picks
    // its own complete months, so a date-filtered subset would break the
    // "which months are complete" decision. startDate/endDate are accepted
    // for backwards compatibility but intentionally not applied.
    void startDate;
    void endDate;
    const transactions = await getTransactions(undefined, {
      excludeInternal: true,
    });

    const result = calculateExpenseVolatility(transactions);

    return {
      standardDeviation: round2(result.standardDeviation),
      mean: round2(result.mean),
      coefficient: round2(result.coefficient),
      monthsUsed: result.monthsUsed,
      span: formatMonthSpan(result.monthsUsed),
    };
  },
});
