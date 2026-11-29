import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Page title (24px Sora). Rendered as the page's single `h1`. */
  title: ReactNode;
  /** Optional one-sentence context line under the title (max 560px). */
  description?: ReactNode;
  /** Right-aligned controls: a menu button, period navigator or one action. */
  actions?: ReactNode;
  className?: string;
}

/**
 * Page title row (spec 7.2). Title and description sit flush left; actions
 * align right and wrap onto their own full-width line on phones.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps): React.JSX.Element {
  return (
    <header className={cn("bk-header", className)}>
      <div className="bk-header-text">
        <h1 className="bk-page-title">{title}</h1>
        {description ? <p className="bk-header-desc">{description}</p> : null}
      </div>
      {actions ? <div className="bk-header-actions">{actions}</div> : null}
    </header>
  );
}

interface SectionHeadingProps {
  title: ReactNode;
  /** Muted span in words ("Jun to Nov 2026"), not a count. */
  meta?: ReactNode;
  /** Heading level element, default `h2`. */
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}

/** Plain section heading (spec 7.6): title plus optional muted meta. */
export function SectionHeading({
  title,
  meta,
  as: Tag = "h2",
  id,
  className,
}: SectionHeadingProps): React.JSX.Element {
  return (
    <div className={cn("bk-section-head", className)}>
      <Tag id={id} className="bk-section-title">
        {title}
      </Tag>
      {meta ? <span className="bk-section-meta">{meta}</span> : null}
    </div>
  );
}
