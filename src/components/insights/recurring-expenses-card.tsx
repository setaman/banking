"use client";

import { CategoryBar } from "@/components/shared/category-bar";
import { CategoryMarker } from "@/components/shared/category-marker";
import {
  CompactTable,
  type CompactColumn,
} from "@/components/shared/compact-table";
import { InsightCard } from "@/components/shared/insight-card";
import { formatCurrency, formatCurrencySigned } from "@/lib/format";
import type {
  InsightGate,
  RecurringInsight,
  RecurringRow,
} from "@/lib/stats/insights";

import { emphasize, MoneyValue } from "./lower-card-utils";

interface RecurringExpensesCardProps {
  /** `InsightsData.recurring`: the card renders the insufficient state itself. */
  gate: InsightGate<RecurringInsight>;
  className?: string;
}

const COLUMNS: readonly CompactColumn<RecurringRow>[] = [
  {
    key: "payee",
    header: "Payment",
    cell: (r) => (
      <>
        <div className="bk-ct-primary">{r.payee}</div>
        <div className="bk-ins-payee-sub">
          <CategoryMarker category={r.category} />
          <span>
            {r.category}
            <span className="bk-ins-payee-extra">, every {r.everyText}</span>
          </span>
        </div>
      </>
    ),
  },
  {
    key: "every",
    header: "Every",
    align: "end",
    secondary: true,
    cell: (r) => r.everyText,
  },
  {
    key: "avg",
    header: "Average",
    align: "end",
    cell: (r) => formatCurrency(r.amount),
  },
];

/**
 * "What goes out every month?" (spec 9.2): monthly total, composition bar and
 * every detected regular payment, plus the regular income as a note.
 */
export function RecurringExpensesCard({
  gate,
  className,
}: RecurringExpensesCardProps): React.JSX.Element {
  const question = "What goes out every month?";
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="ins-recurring"
        question={question}
        insufficient={gate}
        className={className}
      />
    );
  }
  const d = gate.data;
  return (
    <InsightCard
      id="ins-recurring"
      question={question}
      value={<MoneyValue amount={d.monthlyTotal} />}
      unitLabel="a month"
      sentence={emphasize(d.sentence, [`${d.incomeSharePercent} %`])}
      fill
      className={className}
      chart={
        <div className="bk-ins-rec-body">
          <CategoryBar groups={d.composition} hideNote />
          <CompactTable
            columns={COLUMNS}
            rows={d.rows}
            getRowKey={(r) => r.payee}
            caption="Regular monthly payments, largest first"
            foldAt={500}
          />
        </div>
      }
    >
      {d.income.length > 0 ? (
        <p className="bk-ins-rec-income">
          Regular income:{" "}
          {d.income.map((i, idx) => (
            <span key={i.payee}>
              {idx === 0 ? "" : ", "}
              {i.payee} <strong>{formatCurrencySigned(i.amount)}</strong>
            </span>
          ))}
        </p>
      ) : null}
    </InsightCard>
  );
}
