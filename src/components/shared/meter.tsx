import { cn } from "@/lib/utils";

export type MeterTone =
  | "primary"
  | "positive"
  | "negative"
  | "neutral"
  | "muted";

interface MeterProps {
  /** Current value, clamped to 0..max. */
  value: number;
  max?: number;
  tone?: MeterTone;
  /** Accessible name (the visible text above/beside usually says the same). */
  label: string;
  /** Spoken value, e.g. "Account 2 of 2" or "8,1 months". */
  valueText?: string;
  /** `progressbar` for progress, `meter` for a measured quantity. */
  role?: "progressbar" | "meter";
  className?: string;
}

const percent = (value: number, max: number): number =>
  max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

/** 8px meter track with a coloured fill (spec 7.25). */
export function Meter({
  value,
  max = 100,
  tone = "primary",
  label,
  valueText,
  role = "progressbar",
  className,
}: MeterProps): React.JSX.Element {
  return (
    <div
      role={role}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      aria-valuetext={valueText}
      className={cn("bk-meter", className)}
    >
      <div
        className={cn("bk-meter-fill", `bk-meter-fill--${tone}`)}
        style={{ width: `${percent(value, max)}%` }}
      />
    </div>
  );
}

export interface CompareRow {
  label: string;
  value: number;
  /** Displayed value text, e.g. "8,1 months". */
  valueText: string;
  /** `focus` = the value in focus (primary); `reference` = neutral. */
  emphasis?: "focus" | "reference";
  /** Fill colour override, for example `neutral` for the spending colour. */
  tone?: MeterTone;
}

interface CompareRowsProps {
  rows: readonly CompareRow[];
  /** Shared scale maximum; defaults to the largest value. */
  max?: number;
  className?: string;
}

/**
 * Comparison bars on one scale (spec 7.56): label, meter, value per row,
 * all rows sharing one maximum so lengths are comparable.
 */
export function CompareRows({
  rows,
  max,
  className,
}: CompareRowsProps): React.JSX.Element {
  const scale = max ?? Math.max(0, ...rows.map((r) => r.value));
  return (
    <div className={cn("bk-compare", className)}>
      {rows.map((row) => {
        const focus = row.emphasis === "focus";
        return (
          <div key={row.label} className="bk-compare-row">
            <span className="bk-compare-label">{row.label}</span>
            <Meter
              role="meter"
              label={row.label}
              valueText={row.valueText}
              value={row.value}
              max={scale}
              tone={row.tone ?? (focus ? "primary" : "muted")}
            />
            <span className="bk-compare-value">{row.valueText}</span>
          </div>
        );
      })}
    </div>
  );
}
