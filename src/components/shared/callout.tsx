"use client";

import * as React from "react";
import { CircleAlert, Info, RotateCw, TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Disclosure } from "./disclosure";
import { LogBox } from "./log-box";

export type CalloutTone = "negative" | "warning" | "info";

export interface CalloutProps {
  /** negative (default): error with its fix; warning; info: reassurance. */
  tone?: CalloutTone;
  /** What is wrong, in one line. */
  title: React.ReactNode;
  /** Description (13px secondary). Use `children` for extra rich content. */
  description?: React.ReactNode;
  /** Raw technical text: renders a "Technical details" disclosure with a log box. */
  technicalDetails?: string;
  /** Start the disclosure open. */
  detailsOpen?: boolean;
  /** Slot rendered after the description and before the disclosure. */
  children?: React.ReactNode;
  /** The fix first (primary small Button), then secondary actions. */
  actions?: React.ReactNode;
  /** Renders a secondary small "Retry" button after `actions`. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Provider block: disables Retry and shows "Retry in N s", ticking each second. */
  retryAfterSeconds?: number;
  /** Fires when the countdown reaches zero (Retry becomes enabled). */
  onRetryReady?: () => void;
  /** Shows a dismiss icon button at the right. */
  onDismiss?: () => void;
  /** Overrides the default role (alert for negative, status otherwise). */
  role?: "alert" | "status";
  className?: string;
}

const ICONS = {
  negative: CircleAlert,
  warning: TriangleAlert,
  info: Info,
} as const;

/**
 * Tinted callout (spec 7.36): the one error pattern. The whole box is tinted,
 * no border, no side bar. Compose it inside a panel; it has no outer margin.
 */
export function Callout({
  tone = "negative",
  title,
  description,
  technicalDetails,
  detailsOpen,
  children,
  actions,
  onRetry,
  retryLabel = "Retry",
  retryAfterSeconds,
  onRetryReady,
  onDismiss,
  role,
  className,
}: CalloutProps): React.JSX.Element {
  const Icon = ICONS[tone];
  const [remaining, setRemaining] = React.useState(retryAfterSeconds ?? 0);
  const readyRef = React.useRef(onRetryReady);
  React.useEffect(() => {
    readyRef.current = onRetryReady;
  });

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setRemaining(Math.max(0, Math.ceil(retryAfterSeconds ?? 0)));
  }, [retryAfterSeconds]);

  const counting = remaining > 0;
  React.useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          clearInterval(id);
          queueMicrotask(() => readyRef.current?.());
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [counting]);

  const hasActions = actions != null || onRetry != null;

  return (
    <div
      className={cn(
        "bk-callout",
        tone !== "negative" && `bk-callout--${tone}`,
        className
      )}
      role={role ?? (tone === "negative" ? "alert" : "status")}
    >
      <Icon className="bk-callout-icon size-4.5" aria-hidden="true" />
      <div className="bk-callout-body">
        <div className="bk-callout-title">{title}</div>
        {description != null && (
          <p className="bk-callout-desc">{description}</p>
        )}
        {children}
        {technicalDetails != null && (
          <Disclosure
            summary="Technical details"
            open={detailsOpen || undefined}
          >
            <LogBox text={technicalDetails} />
          </Disclosure>
        )}
        {hasActions && (
          <div className="bk-callout-actions">
            {actions}
            {onRetry && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={counting}
                onClick={onRetry}
              >
                {!counting && <RotateCw aria-hidden="true" />}
                {counting ? `${retryLabel} in ${remaining} s` : retryLabel}
              </Button>
            )}
          </div>
        )}
      </div>
      {onDismiss && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="bk-callout-dismiss"
          aria-label="Dismiss"
          onClick={onDismiss}
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
