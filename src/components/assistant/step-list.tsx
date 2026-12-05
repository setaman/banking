import { CircleAlert, CircleCheck } from "lucide-react";

import { LoadingRing } from "@/components/shared/loading-ring";
import type { AssistantStep } from "@/lib/ai/tool-steps";

interface StepListProps {
  /** Steps from `deriveSteps` (tool-steps.ts). */
  readonly steps: readonly AssistantStep[];
  /** Accessible name of the list. */
  readonly label?: string;
}

const STATUS_TEXT = {
  running: "In progress: ",
  done: "Done: ",
  error: "Failed: ",
} as const;

/**
 * Step list (spec 7.46): one row per lookup with a status icon, label,
 * detail line, applied filters and (while running) the elapsed seconds.
 * Used live inside the answer bubble and afterwards inside "How I got this".
 */
export function StepList({
  steps,
  label = "Lookups",
}: StepListProps): React.JSX.Element {
  return (
    <ul className="bk-steps" aria-label={label}>
      {steps.map((step) => (
        <li key={step.id} className={`bk-step bk-step--${step.status}`}>
          {step.status === "running" ? (
            <LoadingRing className="bk-step-icon" />
          ) : step.status === "done" ? (
            <CircleCheck className="bk-step-icon" aria-hidden="true" />
          ) : (
            <CircleAlert className="bk-step-icon" aria-hidden="true" />
          )}
          <div className="bk-step-body">
            <div className="bk-step-label">
              <span className="sr-only">{STATUS_TEXT[step.status]}</span>
              {step.label}
            </div>
            {step.detail ? (
              <div className="bk-step-detail">{step.detail}</div>
            ) : null}
            {step.filtersLine ? (
              <div className="bk-step-filters">{step.filtersLine}</div>
            ) : null}
          </div>
          {step.elapsedSec !== null ? (
            <span className="bk-step-time">{step.elapsedSec} s</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
