"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

import { formatApproxEuro } from "@/lib/format";

import { formatSignedWhole } from "./sandbox-format";

interface ResultBarProps {
  /** DOM id of the hero the bar stands in for. */
  readonly targetId: string;
  readonly compare: boolean;
  /** Signed difference at year 10 (used with `compare`). */
  readonly difference: number;
  /** Scenario balance (compare) or baseline balance at year 10. */
  readonly projected: number;
}

/**
 * Sticky result bar (spec 7.42): below 1280px it keeps the effect visible
 * while the hero is scrolled out of view. The whole bar is a button that
 * scrolls back to the hero. Above 1280px CSS hides it (the results column is
 * sticky there instead). Value changes are not announced; the hero is the
 * live region.
 */
export function ResultBar({
  targetId,
  compare,
  difference,
  projected,
}: ResultBarProps): React.JSX.Element | null {
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById(targetId);
    if (!hero) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setHeroVisible(entry.isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [targetId]);

  // Sit directly above the phone tab bar (sticky, in flow) when it shows.
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const measure = (): void => {
      const bar = document.querySelector<HTMLElement>(".bk-bottombar");
      const shown = bar && getComputedStyle(bar).display !== "none";
      setOffset(shown ? bar.offsetHeight : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  if (heroVisible) return null;

  const label = compare
    ? "Scenario vs baseline in 10 years"
    : "Projected balance in 10 years";
  const value = compare
    ? formatSignedWhole(difference)
    : `${formatApproxEuro(projected)} €`;
  const of = compare ? `${formatApproxEuro(projected)} € projected` : "";
  const tone = !compare
    ? ""
    : Math.round(difference) > 0
      ? "bk-resultbar-v--positive"
      : Math.round(difference) < 0
        ? "bk-resultbar-v--negative"
        : "bk-resultbar-v--flat";

  return (
    <button
      type="button"
      className="bk-resultbar"
      style={{ "--bk-resultbar-offset": `${offset}px` } as React.CSSProperties}
      onClick={() => {
        const reduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        document.getElementById(targetId)?.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "start",
        });
      }}
    >
      <span className="bk-resultbar-body">
        <span className="bk-resultbar-k">{label}</span>
        <span className={`bk-resultbar-v ${tone}`}>
          {value}
          {of ? <span className="bk-resultbar-of"> {of}</span> : null}
        </span>
      </span>
      <ChevronUp size={16} aria-hidden="true" />
    </button>
  );
}
