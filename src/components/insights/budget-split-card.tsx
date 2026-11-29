import { InsightCard } from "@/components/shared/insight-card";
import { Panel } from "@/components/shared/panel";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  GUIDELINE,
  type BudgetSplitFigure,
  type BudgetSplitInsight,
  type InsightGate,
} from "@/lib/stats/insights";

const QUESTION = "How does your income split against the 50/30/20 rule?";

interface BudgetSplitCardProps {
  /** `budgetSplit` from `getInsights()`; omit while loading. */
  gate?: InsightGate<BudgetSplitInsight>;
  loading?: boolean;
  className?: string;
}

type Part = "needs" | "wants" | "saved";

const PARTS: readonly { key: Part; label: string; guide: string }[] = [
  { key: "needs", label: "Needs", guide: "Needs" },
  { key: "wants", label: "Wants", guide: "Wants" },
  { key: "saved", label: "Saved", guide: "Saved" },
];

const NBSP = "\u00a0";
const MINUS = "\u2212";

/** Prose keeps "%", "pp" and "€" with the number before them (spec 7.48). */
const bindUnits = (text: string): string =>
  text.replace(/ (%|pp|€)/g, `${NBSP}$1`);

/** "+4 pp vs 50 % guideline": whole pp, as the spec shows them. */
function vsText(f: BudgetSplitFigure, kind: string): string {
  const sign = f.diffPp > 0 ? "+" : f.diffPp < 0 ? MINUS : "";
  return `${sign}${Math.abs(f.diffPp)}${NBSP}pp vs ${f.guideline}${NBSP}% ${kind}`;
}

/** Value with its unit in `.bk-frac`, e.g. "54 %". */
function Percent({ n }: { n: number }): React.JSX.Element {
  return (
    <>
      {n}
      <span className="bk-frac">&nbsp;%</span>
    </>
  );
}

/**
 * "How does your income split against the 50/30/20 rule?" (spec 9.2 card 2):
 * three figures, the you-vs-guideline bar (7.53) and one coaching sentence.
 * In deficit mode saved is 0 and the bar shows the split of spending.
 */
export function BudgetSplitCard({
  gate,
  loading = false,
  className,
}: BudgetSplitCardProps): React.JSX.Element {
  if (loading || !gate) {
    return (
      <InsightCard
        id="insight-split"
        question={QUESTION}
        className={className}
        loading
      />
    );
  }
  if (gate.status === "insufficient") {
    return (
      <InsightCard
        id="insight-split"
        question={QUESTION}
        insufficient={gate}
        className={className}
      />
    );
  }

  const d = gate.data;
  const figures: Record<Part, BudgetSplitFigure> = {
    needs: d.needs,
    wants: d.wants,
    saved: d.saved,
  };
  const aria = `Your split: needs ${d.needs.percent} %, wants ${d.wants.percent} %, saved ${d.saved.percent} %. Guideline: needs ${GUIDELINE.needs} %, wants ${GUIDELINE.wants} %, saved ${GUIDELINE.saved} %.`;

  return (
    <Panel
      id="insight-split"
      aria-labelledby="insight-split-q"
      className={cn("bk-ins bk-ins-split", className)}
    >
      <div className="bk-ins-head">
        <h2 id="insight-split-q" className="bk-ins-q">
          {QUESTION}
        </h2>
        <span className="bk-ins-basis">{d.basisText}</span>
      </div>

      <div className="bk-ins-split-figs">
        {PARTS.map(({ key, label }) => {
          const f = figures[key];
          const deficitSaved = d.deficitMode && key === "saved";
          return (
            <div key={key} className="bk-ins-split-fig">
              <div className="bk-ins-split-label">
                <span
                  className={`bk-ins-swatch bk-ins-swatch--${key}`}
                  aria-hidden="true"
                />
                {label}
              </div>
              <div
                className={cn(
                  "bk-ins-value",
                  key === "saved" &&
                    (deficitSaved
                      ? "bk-ins-value--negative"
                      : "bk-ins-value--net")
                )}
              >
                <Percent n={f.percent} />
              </div>
              <div className="bk-ins-split-amount">
                {formatCurrency(f.amount)}
              </div>
              <div className="bk-ins-split-vs">
                {vsText(f, key === "saved" ? "target" : "guideline")}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bk-bar-guide" role="img" aria-label={aria}>
        <span className="bk-bar-guide-label">You</span>
        <div className="bk-bar-guide-bar">
          {PARTS.map(({ key }) => {
            const flex = figures[key].exactPercent;
            return flex > 0 ? (
              <div
                key={key}
                className={`bk-bar-guide-seg bk-bar-guide-seg--${key}`}
                style={{ flex: `${flex} 0 0` }}
              />
            ) : null;
          })}
        </div>
        <span className="bk-bar-guide-label">Guideline</span>
        <div className="bk-bar-guide-bar bk-bar-guide-bar--guide">
          {PARTS.map(({ key }) => (
            <div
              key={key}
              className="bk-bar-guide-seg"
              style={{ flex: `${GUIDELINE[key]} 0 0` }}
            />
          ))}
        </div>
        <span />
        <div className="bk-bar-guide-labels" aria-hidden="true">
          {PARTS.map(({ key, guide }) => (
            <span key={key} style={{ flex: `${GUIDELINE[key]} 0 0` }}>
              <span className="bk-bar-guide-name">{guide}&nbsp;</span>
              {GUIDELINE[key]}&nbsp;%
            </span>
          ))}
        </div>
      </div>

      <p className="bk-ins-sentence bk-ins-split-sentence">
        {bindUnits(d.sentence)}
      </p>
    </Panel>
  );
}
