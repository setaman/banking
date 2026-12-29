"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export interface ChartTooltipRow {
  readonly label: string;
  /** Already formatted (money through the shared formatters). */
  readonly value: string;
  /** Marker colour as a `var(--bk-*)` reference; omit for no marker. */
  readonly color?: string;
}

export interface ChartTooltipContent {
  readonly title: string;
  readonly rows: readonly ChartTooltipRow[];
  readonly note?: string;
}

/** Handlers to spread onto a mark or its hit area. */
export interface ChartTooltipTriggerProps {
  readonly "data-chart-tip": string;
  /** The mark's current content, so an open tooltip can follow it. */
  readonly "data-chart-tip-content": string;
  readonly onPointerEnter: (e: React.PointerEvent) => void;
  readonly onPointerMove: (e: React.PointerEvent) => void;
  readonly onPointerLeave: (e: React.PointerEvent) => void;
  readonly onClick: (e: React.MouseEvent) => void;
}

export interface ChartTooltipController {
  /** Key of the mark whose tooltip is open, for its hover state. */
  readonly activeKey: string | null;
  readonly bind: (
    key: string,
    content: ChartTooltipContent
  ) => ChartTooltipTriggerProps;
  /** Render once, anywhere in the component (it portals to the body). */
  readonly tooltip: React.ReactNode;
}

interface OpenTooltip {
  readonly key: string;
  /** JSON of the content, as last read from the mark. */
  readonly content: string;
  readonly x: number;
  readonly y: number;
}

/** Distance to the pointer and to the viewport edges. */
const OFFSET = 12;
const EDGE = 8;

/** Above the pointer, centred; flips below, and stays inside the viewport. */
function TooltipBox({
  content,
  x,
  y,
}: {
  readonly content: ChartTooltipContent;
  readonly x: number;
  readonly y: number;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { offsetWidth: w, offsetHeight: h } = el;
    const { clientWidth, clientHeight } = document.documentElement;
    const maxLeft = clientWidth - w - EDGE;
    const above = y - h - OFFSET;
    const below = Math.max(EDGE, Math.min(y + OFFSET, clientHeight - h - EDGE));
    el.style.left = `${Math.max(EDGE, Math.min(x - w / 2, maxLeft))}px`;
    el.style.top = `${above >= EDGE ? above : below}px`;
  });
  return (
    <div ref={ref} className="bk-chart-tip" role="tooltip">
      <div className="bk-chart-tip-title">{content.title}</div>
      {content.rows.map((row) => (
        <div key={row.label} className="bk-chart-tip-row">
          <span className="bk-chart-tip-label">
            {row.color ? (
              <span
                className="bk-chart-tip-marker"
                style={{ background: row.color }}
              />
            ) : null}
            {row.label}
          </span>
          <span>{row.value}</span>
        </div>
      ))}
      {content.note ? (
        <div className="bk-chart-tip-note">{content.note}</div>
      ) : null}
    </div>
  );
}

/**
 * The one tooltip of the hand-drawn charts (spec 8.4), in place of native
 * titles. Follows the mouse; a tap opens it and a tap elsewhere, a scroll or
 * Escape closes it.
 */
export function useChartTooltip(): ChartTooltipController {
  const id = useId();
  const [open, setOpen] = useState<OpenTooltip | null>(null);
  const openKey = open?.key ?? null;

  useEffect(() => {
    if (openKey === null) return;
    const close = (): void => setOpen(null);
    const onPointerDown = (e: PointerEvent): void => {
      const trigger = (e.target as Element).closest("[data-chart-tip]");
      if (trigger?.getAttribute("data-chart-tip") !== `${id}${openKey}`)
        close();
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") close();
    };
    // Follow the mark: show its new data, close when it goes. Watching the DOM
    // also covers marks rendered below this component (MeasuredSvg, MiniSvg).
    const marks = new MutationObserver(() => {
      const content = document
        .querySelector(`[data-chart-tip="${id}${openKey}"]`)
        ?.getAttribute("data-chart-tip-content");
      setOpen((prev) => {
        if (!prev || !content) return null;
        return content === prev.content ? prev : { ...prev, content };
      });
    });
    marks.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-chart-tip", "data-chart-tip-content"],
    });
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      marks.disconnect();
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [id, openKey]);

  const bind = useCallback(
    (key: string, content: ChartTooltipContent): ChartTooltipTriggerProps => {
      const json = JSON.stringify(content);
      const show = (e: React.MouseEvent): void =>
        setOpen({ key, content: json, x: e.clientX, y: e.clientY });
      // Touch pointers enter and leave around every tap: they use onClick only.
      const hover = (e: React.PointerEvent): void => {
        if (e.pointerType !== "touch") show(e);
      };
      return {
        "data-chart-tip": `${id}${key}`,
        "data-chart-tip-content": json,
        onPointerEnter: hover,
        onPointerMove: hover,
        onPointerLeave: (e) => {
          if (e.pointerType !== "touch") setOpen(null);
        },
        onClick: show,
      };
    },
    [id]
  );

  return {
    activeKey: openKey,
    bind,
    tooltip: open
      ? createPortal(
          <TooltipBox
            content={JSON.parse(open.content) as ChartTooltipContent}
            x={open.x}
            y={open.y}
          />,
          document.body
        )
      : null,
  };
}
