import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface KeyValueItem {
  /** Stable React key; defaults to the index. */
  id?: string;
  /** Left label (13px secondary). */
  label: ReactNode;
  /** Right value (13px 500, tabular). */
  value: ReactNode;
  /** Optional 12px muted second line under the value (span, date, source). */
  sub?: ReactNode;
  /** Income values use the positive colour. */
  tone?: "positive";
}

interface KeyValueListProps {
  items: readonly KeyValueItem[];
  /** Facts block of an insight card: tighter rows, hairline above the first. */
  facts?: boolean;
  className?: string;
}

/**
 * Key-value list (spec 7.20): label left, value right, hairline between rows.
 * A description list, so assistive tech announces the pairs.
 */
export function KeyValueList({
  items,
  facts = false,
  className,
}: KeyValueListProps): React.JSX.Element {
  return (
    <dl className={cn("bk-kv-list", facts && "bk-kv-list--facts", className)}>
      {items.map((item, i) => (
        <div
          key={item.id ?? i}
          className={cn("bk-kv-row", item.sub && "bk-kv-row--wrap")}
        >
          <dt className="bk-kv-key">{item.label}</dt>
          <dd
            className={cn(
              "bk-kv-val",
              item.tone === "positive" && "bk-kv-val--positive"
            )}
          >
            {item.value}
            {item.sub ? <span className="bk-kv-sub">{item.sub}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
