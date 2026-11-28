"use client";

import { useMemo } from "react";
import { Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { EmergencyFund } from "@/lib/stats/calculations";
import { formatCurrency } from "@/lib/format";

import {
  MotionCard,
  getOklchBadgeStyle,
  useChartTheme,
} from "@/components/insights/shared";

interface SafetyNetCardProps {
  emergencyFund: EmergencyFund;
}

/** Emergency fund coverage gauge. */
export function SafetyNetCard({ emergencyFund }: SafetyNetCardProps) {
  const { isDark } = useChartTheme();

  // Safety Net Gauge
  const safetyNetBaseColor = useMemo(() => {
    if (emergencyFund.months >= 6) return "0.7 0.18 150"; // Green
    if (emergencyFund.months >= 3) return "0.8 0.15 80"; // Orange
    return "0.7 0.2 340"; // Pink/Red
  }, [emergencyFund.months]);

  const safetyNetColor = `oklch(${safetyNetBaseColor})`;

  return (
    <MotionCard
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="border-primary/10 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-teal-500/5 opacity-50" />
      <CardHeader className="relative z-10 flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-emerald-400" />
            Safety Net
          </CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Emergency fund coverage
          </p>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="flex flex-col items-center justify-center py-8">
          <div className="relative">
            <svg className="h-48 w-48 -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="80"
                fill="none"
                stroke={
                  isDark
                    ? "oklch(0.3 0.05 260 / 0.2)"
                    : "oklch(0.92 0.02 260 / 0.4)"
                }
                strokeWidth="16"
              />
              <circle
                cx="96"
                cy="96"
                r="80"
                fill="none"
                stroke={safetyNetColor}
                strokeWidth="16"
                strokeDasharray={`${(emergencyFund.months / 12) * 502.65} 502.65`}
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 8px ${safetyNetColor})`,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p
                className="text-5xl font-bold"
                style={{ color: safetyNetColor }}
              >
                {emergencyFund.months.toFixed(1)}
              </p>
              <p className="text-muted-foreground text-sm">months</p>
            </div>
          </div>
          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              Current Balance: {formatCurrency(emergencyFund.balance)}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Avg Monthly Expenses:{" "}
              {formatCurrency(emergencyFund.avgMonthlyExpenses)}
            </p>
            <Badge
              className="mt-4 px-3 py-1 font-semibold"
              style={getOklchBadgeStyle(safetyNetBaseColor, isDark)}
            >
              {emergencyFund.months >= 6
                ? "Excellent Coverage"
                : emergencyFund.months >= 3
                  ? "Good Coverage"
                  : "Building Funds"}
            </Badge>
          </div>
        </div>
      </CardContent>
    </MotionCard>
  );
}
