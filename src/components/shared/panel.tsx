import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PanelProps extends Omit<
  ComponentPropsWithoutRef<"section">,
  "title"
> {
  /** Card title (14px Sora). Omit for a head-less panel. */
  title?: ReactNode;
  /** Right-aligned 12px muted meta in the head (a count, a span, a link). */
  meta?: ReactNode;
  /** Optional muted sub line under the head. */
  description?: ReactNode;
  /** Heading element for the title, default `h2`. */
  titleAs?: "h2" | "h3";
  /**
   * Chart-card variant (`.bk-card--fill`): a flex column. Put the chart in a
   * `PanelFill` (or a `.bk-chart-fill` element) so it takes the remaining
   * height and cards in one grid row end at the same height.
   */
  fill?: boolean;
  /** Render as another element, e.g. `div` or `article`. Default `section`. */
  as?: "section" | "div" | "article";
}

/**
 * Card with optional head (spec 7.3). Background `--bk-panel`, 1px border,
 * 12px radius, 20px padding (16px on phones). No blur, gradient or hover
 * effects. The section is labelled by its title when one is given.
 */
export function Panel({
  title,
  meta,
  description,
  titleAs: TitleTag = "h2",
  fill = false,
  as: Tag = "section",
  className,
  children,
  id,
  ...rest
}: PanelProps): React.JSX.Element {
  const titleId = title && id ? `${id}-title` : undefined;
  return (
    <Tag
      id={id}
      aria-labelledby={titleId}
      className={cn("bk-card", fill && "bk-card--fill", className)}
      {...rest}
    >
      {title || meta ? (
        <div className="bk-card-head">
          {title ? (
            <TitleTag id={titleId} className="bk-card-title">
              {title}
            </TitleTag>
          ) : null}
          {meta ? <span className="bk-card-meta">{meta}</span> : null}
        </div>
      ) : null}
      {description ? <p className="bk-card-sub">{description}</p> : null}
      {children}
    </Tag>
  );
}

/**
 * Chart area of a `fill` panel: takes the remaining height (min 220px, 200px
 * on phones). Charts inside are drawn at its measured size.
 */
export function PanelFill({
  className,
  ...rest
}: ComponentPropsWithoutRef<"div">): React.JSX.Element {
  return <div className={cn("bk-chart-fill", className)} {...rest} />;
}
