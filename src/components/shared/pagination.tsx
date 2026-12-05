import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /**
   * `centered`: Previous / Page X of Y / Next in the middle (hidden for a
   * single page). `count`: the count at the left ("Showing 12 of 24 runs")
   * and the controls at the right; the count stays when there is one page.
   */
  variant?: "centered" | "count";
  /** Count variant: the left text. */
  count?: ReactNode;
  /** Span the card edges (negative margin of the card padding). Default true. */
  bleed?: boolean;
  className?: string;
}

/** Pagination row (spec 7.19). Controlled; no URL handling inside. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  variant = "centered",
  count,
  bleed = true,
  className,
}: PaginationProps): React.JSX.Element | null {
  const multi = pageCount > 1;
  if (!multi && variant === "centered") return null;

  return (
    <nav
      aria-label="Pages"
      className={cn(
        "bk-pagination",
        variant === "count" && "bk-pagination--count",
        bleed && "bk-pagination--bleed",
        className
      )}
    >
      {variant === "count" ? <span>{count}</span> : null}
      {multi ? (
        <div className="bk-pagination-controls">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <span aria-current="page">
            Page {page} of {pageCount}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
