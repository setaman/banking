import { cn } from "@/lib/utils";

export interface ChartLegendItem {
  readonly label: string;
  /** Any CSS colour, e.g. `var(--bk-income)` or a palette value. */
  readonly color: string;
  /** Value-legend variant: shown after the label ("24.198 €"). */
  readonly value?: string;
}

interface ChartLegendProps {
  readonly items: readonly ChartLegendItem[];
  readonly className?: string;
  readonly hidden?: boolean;
}

/** 8px dot + 11px label (§8.5); with `value` it is the value legend. */
export function ChartLegend({
  items,
  className,
  hidden,
}: ChartLegendProps): React.JSX.Element | null {
  if (items.length < 2 && !items.some((i) => i.value)) return null;
  return (
    <ul className={cn("bk-legend", className)} hidden={hidden}>
      {items.map((item) => (
        <li key={item.label} className="bk-legend-item">
          <span
            className="bk-legend-swatch"
            style={{ background: item.color }}
            aria-hidden="true"
          />
          <span>{item.label}</span>
          {item.value ? (
            <span className="bk-legend-value">{item.value}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
