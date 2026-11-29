import {
  formatApproxEuro,
  formatCurrencySigned,
  formatCurrencyWhole,
} from "@/lib/format";
import type { SandboxPoint } from "@/lib/stats/sandbox-projector";

import { formatSignedWhole, monthLabelAt } from "./sandbox-format";

/** DOM id of the hero, observed by the result bar. */
export const RESULT_HERO_ID = "sandbox-hero";

interface ResultHeroProps {
  /** The 121 monthly points of the projection. */
  readonly points: readonly SandboxPoint[];
  /** Number of what-ifs in the scenario (switched on or off). */
  readonly ruleCount: number;
  /** Number of what-ifs switched on. */
  readonly enabledCount: number;
  /** Current total balance. */
  readonly balance: number;
  /** Mean monthly net over the complete months. */
  readonly meanMonthlyNet: number;
  /** "Jun to Oct 2026". */
  readonly spanLabel: string;
}

/** `+31.024` and the euro sign at hero-cents size. */
function HeroFigure({ text }: { readonly text: string }): React.JSX.Element {
  const index = text.lastIndexOf(" ");
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="bk-hero-cents">{text.slice(index)}</span>
    </>
  );
}

interface MilestoneProps {
  readonly label: string;
  readonly point: SandboxPoint | undefined;
  readonly compare: boolean;
}

function Milestone({
  label,
  point,
  compare,
}: MilestoneProps): React.JSX.Element | null {
  if (!point) return null;
  return (
    <div className="bk-sbx-mile">
      <span className="bk-sbx-mile-k">{label}</span>
      <span className="bk-sbx-mile-v">
        <HeroFigure
          text={
            compare
              ? formatSignedWhole(point.scenario - point.baseline)
              : formatApproxEuro(point.baseline) + " €"
          }
        />
      </span>
      {compare ? (
        <span className="bk-sbx-mile-sub">
          {formatApproxEuro(point.scenario)}&nbsp;&euro; instead of{" "}
          {formatApproxEuro(point.baseline)}&nbsp;&euro;
        </span>
      ) : null}
    </div>
  );
}

/**
 * Sandbox hero (spec 9.4): the effect of the scenario. With what-ifs it shows
 * the signed difference at month 120 and milestones as differences; without
 * them the baseline balance. The region is the page's live region, so edits
 * are announced here once.
 */
export function ResultHero({
  points,
  ruleCount,
  enabledCount,
  balance,
  meanMonthlyNet,
  spanLabel,
}: ResultHeroProps): React.JSX.Element {
  const end = points[points.length - 1];
  const compare = ruleCount > 0;
  const dateLabel = monthLabelAt(end.month);
  const difference = end.scenario - end.baseline;

  return (
    <section
      id={RESULT_HERO_ID}
      className="bk-card bk-hero bk-sbx-hero"
      aria-live="polite"
      aria-label="Result"
    >
      <div className="bk-hero-inner">
        <div className="bk-hero-left">
          <span className="bk-hero-label bk-sbx-hero-label">
            <span>
              {compare
                ? "Scenario vs baseline in 10 years"
                : "Projected balance in 10 years"}
            </span>
            <span className="bk-sbx-hero-label-meta">{dateLabel}</span>
          </span>
          <div className="bk-hero-value">
            <HeroFigure
              text={
                compare
                  ? formatSignedWhole(difference)
                  : formatApproxEuro(end.baseline) + " €"
              }
            />
          </div>
          <div className="bk-hero-change">
            {compare ? (
              <>
                <span>{formatApproxEuro(end.scenario)}&nbsp;&euro;</span>
                <span className="bk-hero-vs">
                  projected, instead of {formatApproxEuro(end.baseline)}
                  &nbsp;&euro;
                </span>
              </>
            ) : (
              <>
                <span>{formatCurrencyWhole(balance)}</span>
                <span className="bk-hero-vs">
                  today, plus your average of{" "}
                  {formatCurrencySigned(meanMonthlyNet)} a month ({spanLabel})
                </span>
              </>
            )}
          </div>
          <div className="bk-hero-sub">
            {compare
              ? `${enabledCount} of ${ruleCount} what-ifs on`
              : "Your baseline. Add a what-if to compare."}
          </div>
        </div>
        <div className="bk-sbx-hero-right">
          <Milestone
            label="After 1 year"
            point={points[12]}
            compare={compare}
          />
          <Milestone
            label="After 5 years"
            point={points[60]}
            compare={compare}
          />
        </div>
      </div>
    </section>
  );
}
