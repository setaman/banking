"use client";

import { Repeat } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { RecurringTransactionGroup } from "@/lib/stats/categories";
import { formatCurrency } from "@/lib/format";

import {
  MotionCard,
  getOklchBadgeStyle,
  useChartTheme,
} from "@/components/insights/shared";

interface RecurringExpensesCardProps {
  recurringExpenses: RecurringTransactionGroup[];
}

/** List of detected recurring (monthly) expenses. */
export function RecurringExpensesCard({
  recurringExpenses,
}: RecurringExpensesCardProps) {
  const { isDark } = useChartTheme();

  return (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="border-primary/10 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-50" />
      <CardHeader className="relative z-10 flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-purple-400" />
            Recurring Expenses
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Detected monthly patterns
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        {recurringExpenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Repeat className="text-muted-foreground mb-4 h-12 w-12" />
            <p className="text-muted-foreground">
              No recurring expenses detected
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Need at least 3 similar transactions to detect patterns
            </p>
          </div>
        ) : (
          <div className="max-h-[320px] space-y-3 overflow-y-auto pr-2">
            {recurringExpenses.slice(0, 10).map((group, idx) => {
              const baseColors = [
                "0.6 0.2 260", // Blue
                "0.65 0.2 310", // Magenta
                "0.7 0.18 150", // Green
                "0.8 0.15 80", // Orange
                "0.7 0.2 340", // Pink
              ];
              const baseColor = baseColors[idx % 5];

              return (
                <div
                  key={idx}
                  className="glass-panel bg-card/30 hover:bg-card/50 flex items-center justify-between rounded-xl border border-white/5 p-4 transition-all duration-200"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-foreground truncate text-base font-semibold">
                      {group.counterparty}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3">
                      <Badge
                        className="px-2 py-0.5 text-xs font-bold"
                        style={getOklchBadgeStyle(baseColor, isDark)}
                      >
                        {group.category}
                      </Badge>
                      <span className="text-muted-foreground/90 text-xs font-medium">
                        ~{Math.round(group.averageInterval)} days
                      </span>
                    </div>
                  </div>
                  <div className="ml-4 text-right">
                    <p className="text-foreground text-lg font-bold">
                      {formatCurrency(group.averageAmount)}
                    </p>
                    <p className="text-muted-foreground/80 mt-0.5 text-xs font-medium">
                      {group.transactions.length}× occurrences
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </MotionCard>
  );
}
