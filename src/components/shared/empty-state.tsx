import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  /** `page` replaces all page content; `panel` sits inside a card. */
  level: "page" | "panel";
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  /**
   * At most one button, and only when it is the direct fix ("Clear all
   * filters", "Connect your bank"). Pass the rendered `<Button>`.
   */
  action?: ReactNode;
  /** Panel level only: centre vertically in the height the row gives the card. */
  centered?: boolean;
  className?: string;
}

/**
 * Empty state (spec 7.22). Panel-level keeps the card head above it; a page
 * never shows a stack of panel-level empties (use page level then).
 */
export function EmptyState({
  level,
  icon: Icon,
  title,
  description,
  action,
  centered = false,
  className,
}: EmptyStateProps): React.JSX.Element {
  const page = level === "page";
  const p = page ? "bk-empty-page" : "bk-empty-panel";
  return (
    <div
      className={cn(
        p,
        !page && centered && "bk-empty-panel--center",
        className
      )}
    >
      {Icon ? <Icon aria-hidden="true" strokeWidth={1.5} /> : null}
      <p className={`${p}-title`}>{title}</p>
      {description ? <p className={`${p}-desc`}>{description}</p> : null}
      {action ? <div className="bk-empty-action">{action}</div> : null}
    </div>
  );
}
