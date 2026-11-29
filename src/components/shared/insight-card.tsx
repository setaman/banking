import type { ReactNode } from "react";
import { History } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { EmptyState } from "./empty-state";
import { KeyValueList, type KeyValueItem } from "./key-value-list";
import { Panel } from "./panel";

/** Structural subset of W08's `InsightInsufficient`. */
export interface InsightInsufficientCopy {
  title: string;
  description: string;
}

interface InsightCardProps {
  /** Stable id; the card is labelled by its question. */
  id: string;
  /** The question as the title, in plain words. */
  question: ReactNode;
  /** The basis at the right ("Detected from Jun to Oct 2026"); under the title on phones. */
  basis?: ReactNode;
  /**
   * The number. Put the unit in `<span className="bk-frac">`:
   * `<>8,1<span className="bk-frac"> months</span></>`.
   */
  value?: ReactNode;
  valueTone?: "net" | "positive";
  /** Short unit label next to the number ("a month", "by Nov 2036"). */
  unitLabel?: ReactNode;
  /** Optional status badge after the number. */
  badge?: ReactNode;
  /** One sentence that answers the question; wrap key figures in `<strong>`. */
  sentence?: ReactNode;
  /** The graphic, drawn at its measured size. */
  chart?: ReactNode;
  /** Facts: inputs behind the number. Rows, or any node. */
  facts?: readonly KeyValueItem[] | ReactNode;
  /** Chart-card variant: ends at the row height with its neighbours. */
  fill?: boolean;
  /** Not enough history: keeps the title and shows the panel-level empty. */
  insufficient?: InsightInsufficientCopy;
  /** Skeleton in this anatomy. */
  loading?: boolean;
  /** Extra content after the facts (a caveat, a footer line). */
  children?: ReactNode;
  className?: string;
}

const isFacts = (v: unknown): v is readonly KeyValueItem[] => Array.isArray(v);

/**
 * Insight card (spec 7.48): question, number, one sentence, graphic, facts.
 * A `section` labelled by its question.
 */
export function InsightCard({
  id,
  question,
  basis,
  value,
  valueTone,
  unitLabel,
  badge,
  sentence,
  chart,
  facts,
  fill = false,
  insufficient,
  loading = false,
  children,
  className,
}: InsightCardProps): React.JSX.Element {
  const titleId = `${id}-q`;
  return (
    <Panel
      id={id}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
      fill={fill || Boolean(insufficient)}
      className={cn("bk-ins", className)}
    >
      <div className="bk-ins-head">
        <h2 id={titleId} className="bk-ins-q">
          {question}
        </h2>
        {basis && !loading ? (
          <span className="bk-ins-basis">{basis}</span>
        ) : null}
      </div>

      {loading ? (
        <>
          <Skeleton className="bk-ins-skel-value" />
          <Skeleton className="bk-ins-skel-sentence" />
          <Skeleton className="bk-ins-skel-chart" />
        </>
      ) : insufficient ? (
        <EmptyState
          level="panel"
          centered
          icon={History}
          title={insufficient.title}
          description={insufficient.description}
        />
      ) : (
        <>
          {value !== undefined ? (
            <div className="bk-ins-answer">
              <span
                className={cn(
                  "bk-ins-value",
                  valueTone && `bk-ins-value--${valueTone}`
                )}
              >
                {value}
              </span>
              {unitLabel ? (
                <span className="bk-ins-value-label">{unitLabel}</span>
              ) : null}
              {badge}
            </div>
          ) : null}
          {sentence ? <p className="bk-ins-sentence">{sentence}</p> : null}
          {chart ? <div className="bk-ins-chart">{chart}</div> : null}
          {isFacts(facts) ? <KeyValueList facts items={facts} /> : facts}
          {children}
        </>
      )}
    </Panel>
  );
}
