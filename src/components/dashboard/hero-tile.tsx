"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { HeroSparkline } from "@/components/charts/mini";
import {
  formatCurrency,
  formatCurrencySigned,
  formatPercent,
  splitMoney,
} from "@/lib/format";
import type { DashboardHero } from "@/lib/stats/dashboard";

const COUNT_UP_MS = 600;

/** Ease-out with the spec easing's feel (cubic-bezier(0.16, 1, 0.3, 1)). */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/**
 * Animates a number to `target` over 600ms (spec 10). The first value counts
 * up from 0, later values from the previous one. Reduced motion skips it.
 */
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const valueRef = useRef(0);

  useEffect(() => {
    valueRef.current = value;
  });

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const from = fromRef.current;
    if (reduce.matches || from === target) {
      fromRef.current = target;
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / COUNT_UP_MS);
      setValue(from + (target - from) * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fromRef.current = valueRef.current;
    };
  }, [target]);

  return value;
}

interface HeroTileProps {
  hero: DashboardHero;
}

/**
 * Balance hero (spec 7.4; total, or one account when selected): figure with two context lines (change vs the
 * previous month end, change since the sparkline start) and the month-end
 * sparkline. The sparkline moves under the figures below 560px hero width.
 */
export function HeroTile({ hero }: HeroTileProps): React.JSX.Element {
  const shown = useCountUp(hero.total);
  const { integer, fraction } = splitMoney(shown);
  const prev = hero.vsPrevMonthEnd;
  const since = hero.sinceStart;
  const first = hero.monthEnds[0];
  const last = hero.monthEnds[hero.monthEnds.length - 1];
  const title = hero.accountName
    ? `${hero.accountName} balance today`
    : "Total balance today";
  const Chevron = prev && prev.amount < 0 ? ChevronDown : ChevronUp;
  // Beyond ±999 % the percentage misleads (spec 5.4), so only the amount shows.
  const showPct = prev?.pct != null && Math.abs(prev.pct) <= 999;

  const summary =
    first && last
      ? `${hero.accountName ?? "Total"} balance at month end, ${first.label} to ${last.label}, from ${formatCurrency(first.total)} to ${formatCurrency(last.total)}`
      : undefined;

  return (
    <section
      className="bk-card bk-hero bk-span-8 bk-md-span-12"
      aria-label={title}
    >
      <div className="bk-hero-inner">
        <div className="bk-hero-left">
          <span className="bk-hero-label">{title}</span>
          <div className="bk-hero-value" aria-hidden="true">
            {integer}
            <span className="bk-hero-cents">{fraction}</span>
          </div>
          <span className="sr-only">{formatCurrency(hero.total)}</span>
          {prev ? (
            <div className="bk-hero-change">
              {prev.amount !== 0 ? (
                <Chevron size={12} strokeWidth={3} aria-hidden="true" />
              ) : null}
              <span>{formatCurrencySigned(prev.amount)}</span>
              {showPct ? (
                <span className="bk-hero-change-pct">
                  ({formatPercent(prev.pct ?? 0, { sign: true })})
                </span>
              ) : null}
              <span className="bk-hero-vs">vs {prev.dateLabel}</span>
            </div>
          ) : null}
          {since ? (
            <div className="bk-hero-sub">
              {formatCurrencySigned(since.amount)} since {since.dateLabel}
            </div>
          ) : null}
        </div>
        {hero.monthEnds.length > 0 ? (
          <HeroSparkline
            monthEnds={hero.monthEnds}
            accountName={hero.accountName}
          />
        ) : null}
      </div>
      {summary ? <span className="sr-only">{summary}</span> : null}
    </section>
  );
}
