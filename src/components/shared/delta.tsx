import { ChevronDown, ChevronUp } from "lucide-react";

import type { ChangeIndicator } from "@/lib/stats/change-indicator";
import { cn } from "@/lib/utils";

interface DeltaProps {
  /** Result of `computeChange`. `null` = no previous data. */
  change: ChangeIndicator | null;
  /** `hero` = white text on the hero tile (13px). Default is the 11px stat size. */
  variant?: "stat" | "hero";
  /** Keep the 16px line when `change` is null so tiles share a rhythm. Default true. */
  reserve?: boolean;
  className?: string;
}

/**
 * Change indicator (spec 5.4): chevron, signed value and muted "vs Oct".
 * Colour follows meaning (tone), the chevron and sign always accompany it.
 * Flat changes show "±0,0 %" in muted text without an arrow.
 */
export function Delta({
  change,
  variant = "stat",
  reserve = true,
  className,
}: DeltaProps): React.JSX.Element | null {
  if (!change) {
    return reserve ? (
      <div className={cn("bk-delta", className)} aria-hidden="true" />
    ) : null;
  }

  if (change.mode === "note") {
    return (
      <div className={cn("bk-delta", className)}>
        <span className="bk-delta-vs">{change.text}</span>
      </div>
    );
  }

  const Chevron = change.direction === "up" ? ChevronUp : ChevronDown;
  return (
    <div
      className={cn(
        "bk-delta",
        variant === "hero" && "bk-delta--hero",
        variant === "stat" && change.tone === "positive" && "bk-delta--good",
        variant === "stat" && change.tone === "negative" && "bk-delta--bad",
        className
      )}
    >
      {change.direction !== "flat" ? (
        <Chevron size={10} strokeWidth={3} aria-hidden="true" />
      ) : null}
      <span>{change.text}</span>
      <span className="bk-delta-vs">{change.vsLabel}</span>
    </div>
  );
}
