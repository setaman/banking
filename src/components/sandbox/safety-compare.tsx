import { CompareRows, type CompareRow } from "@/components/shared/meter";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";

import { formatMonthsCover } from "./sandbox-format";

/** Within this many months the scenario counts as the same as the baseline. */
const SAME_THRESHOLD = 0.05;

interface SafetyCompareProps {
  /** Months of average spending the balance covers today. */
  readonly todayMonths: number;
  /** Months covered by the baseline balance in 10 years. */
  readonly baselineMonths: number;
  /** Months covered by the scenario balance in 10 years; null without what-ifs. */
  readonly scenarioMonths: number | null;
  /** Average monthly spending used for the conversion. */
  readonly averageSpending: number;
  /** "Jun to Oct 2026". */
  readonly spanLabel: string;
}

function StatusBadge({
  difference,
}: {
  readonly difference: number;
}): React.JSX.Element {
  if (difference > SAME_THRESHOLD) {
    return <Badge variant="positive">Stronger than baseline</Badge>;
  }
  if (difference < -SAME_THRESHOLD) {
    return <Badge variant="negative">Weaker than baseline</Badge>;
  }
  return <Badge variant="neutral">Same as baseline</Badge>;
}

/**
 * Safety net card (spec 9.4): months of average spending the balance covers,
 * today, at baseline and with the scenario, as comparison bars on one scale
 * (spec 7.56) with a status badge. Without what-ifs: today and in 10 years,
 * no badge.
 */
export function SafetyCompare({
  todayMonths,
  baselineMonths,
  scenarioMonths,
  averageSpending,
  spanLabel,
}: SafetyCompareProps): React.JSX.Element {
  const rows: CompareRow[] = [
    {
      label: "Today",
      value: Math.max(0, todayMonths),
      valueText: formatMonthsCover(todayMonths),
      tone: "muted",
    },
    {
      label: scenarioMonths === null ? "In 10 years" : "Baseline",
      value: Math.max(0, baselineMonths),
      valueText: formatMonthsCover(baselineMonths),
      tone: "neutral",
    },
  ];
  if (scenarioMonths !== null) {
    rows.push({
      label: "Scenario",
      value: Math.max(0, scenarioMonths),
      valueText: formatMonthsCover(scenarioMonths),
      emphasis: "focus",
    });
  }

  return (
    <section className="bk-card bk-sbx-safety" aria-labelledby="sandbox-safety">
      <div className="bk-card-head bk-sbx-safety-head">
        <h2 id="sandbox-safety" className="bk-card-title">
          Safety net
        </h2>
        {scenarioMonths !== null ? (
          <StatusBadge difference={scenarioMonths - baselineMonths} />
        ) : null}
      </div>
      <p className="bk-card-sub">
        Months of average spending your balance covers, today and in 10 years
      </p>
      <CompareRows rows={rows} />
      <p className="bk-sbx-safety-note">
        Average spending is {formatCurrency(averageSpending)} a month
        {spanLabel ? `, ${spanLabel}` : ""}.
      </p>
    </section>
  );
}
