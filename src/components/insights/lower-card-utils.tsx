import type { ReactNode } from "react";

import { formatDayMonth, splitMoney } from "@/lib/format";

const wholeFormat = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
});

/** Grouped whole-number part of an amount ("1.582"), for the insight value. */
export function wholeInteger(n: number): string {
  return wholeFormat.format(Math.round(n));
}

/** "4 Nov" day label for chart tooltips and axis labels. */
export const dayLabel = (iso: string): string => formatDayMonth(iso);

/**
 * Wraps each of `parts` in `<strong>` inside the engine's `sentence`, so the
 * wording stays with the engine and the figures get the 500 weight (spec 7.48).
 * A part that is not found is simply not emphasised.
 */
export function emphasize(
  sentence: string,
  parts: readonly string[]
): ReactNode {
  let nodes: (string | React.JSX.Element)[] = [sentence];
  parts.forEach((part, p) => {
    nodes = nodes.flatMap((node, n) => {
      if (typeof node !== "string") return [node];
      const at = node.indexOf(part);
      if (at < 0) return [node];
      return [
        node.slice(0, at),
        <strong key={`${p}-${n}`}>{part}</strong>,
        node.slice(at + part.length),
      ];
    });
  });
  return nodes;
}

/** Basis shown on an insufficient card: the current month, "Nov 2026". */
export function currentMonthBasis(): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
  }).format(new Date());
}

/** Insight value with the cents and euro sign in `.bk-frac` ("1.582,98 €"). */
export function MoneyValue({
  amount,
  sign = false,
}: {
  amount: number;
  sign?: boolean;
}): React.JSX.Element {
  const { integer, fraction } = splitMoney(amount, { sign });
  return (
    <>
      {integer}
      <span className="bk-frac">{fraction}</span>
    </>
  );
}
