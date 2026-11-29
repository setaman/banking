import * as React from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface DisclosureProps extends Omit<
  React.ComponentProps<"details">,
  "children"
> {
  /** Summary text, e.g. "Technical details". */
  summary: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Native `details` disclosure (spec 7.37). Chevron rotates 90 degrees in
 * 150 ms. Pass `open` / `onToggle` to control it, or `defaultOpen` via the
 * native `open` attribute.
 */
export function Disclosure({
  summary,
  children,
  className,
  ...props
}: DisclosureProps): React.JSX.Element {
  return (
    <details className={cn("bk-disclosure", className)} {...props}>
      <summary>
        <ChevronRight className="bk-disclosure-chevron" aria-hidden="true" />
        {summary}
      </summary>
      <div className="bk-disclosure-body">{children}</div>
    </details>
  );
}
