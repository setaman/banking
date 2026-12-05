"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, Info, TriangleAlert } from "lucide-react";

import { CategoryMarker } from "@/components/shared/category-marker";
import {
  CompactTable,
  type CompactColumn,
} from "@/components/shared/compact-table";
import { StepList } from "@/components/assistant/step-list";
import {
  buildEvidenceSummary,
  formatEvidenceDate,
  parseTransactionEvidence,
  type TransactionEntry,
  type TransactionEvidence,
} from "@/lib/ai/parse-tool-evidence";
import {
  deriveSteps,
  finishedLookups,
  getPartToolName,
  getStepDoneLabel,
  type AssistantStep,
  type StepPartLike,
} from "@/lib/ai/tool-steps";
import { formatCurrencySigned } from "@/lib/format";

// ---------------------------------------------------------------------------
// Evidence table (spec 7.47): Date | Payee (+ description) | Category | Amount.
// The payee is the first column so a narrow answer folds date and category
// into a muted second line of it.
// ---------------------------------------------------------------------------

interface EvidenceRow extends TransactionEntry {
  readonly key: string;
}

const COLUMNS: readonly CompactColumn<EvidenceRow>[] = [
  {
    key: "payee",
    header: "Payee",
    cell: (row) => (
      <>
        <div className="bk-prov-payee">{row.counterparty}</div>
        {row.description ? (
          <div className="bk-prov-sub bk-prov-desc">{row.description}</div>
        ) : null}
      </>
    ),
  },
  {
    key: "date",
    header: "Date",
    secondary: true,
    cell: (row) => (
      <span className="bk-prov-date">{formatEvidenceDate(row.date)}</span>
    ),
  },
  {
    key: "category",
    header: "Category",
    secondary: true,
    cell: (row) => (
      <span className="bk-prov-cat">
        <CategoryMarker category={row.category} />
        {row.category}
      </span>
    ),
  },
  {
    key: "amount",
    header: "Amount",
    align: "end",
    tone: (row) => (row.amount > 0 ? "income" : undefined),
    cell: (row) => formatCurrencySigned(row.amount),
  },
];

function EvidenceTable({
  evidence,
  caption,
}: {
  evidence: TransactionEvidence;
  caption: string;
}): React.JSX.Element {
  const rows = useMemo<EvidenceRow[]>(
    () => evidence.rows.map((row, i) => ({ ...row, key: `${i}` })),
    [evidence.rows]
  );
  return (
    <CompactTable
      columns={COLUMNS}
      rows={rows}
      getRowKey={(row) => row.key}
      caption={caption}
      evidence
      previewRows={5}
      foldedLine={(row) => `${formatEvidenceDate(row.date)}, ${row.category}`}
      note={
        evidence.truncationNote ? (
          <p className="bk-provenance-note bk-provenance-note--info">
            <Info aria-hidden="true" />
            <span>{evidence.truncationNote}</span>
          </p>
        ) : undefined
      }
    />
  );
}

// ---------------------------------------------------------------------------
// Provenance disclosure (spec 7.37): "How I got this", collapsed by default,
// the summary line always visible.
// ---------------------------------------------------------------------------

export interface ToolEvidencePanelProps {
  /** The assistant message's parts (only tool parts are read). */
  readonly parts: readonly StepPartLike[];
}

interface Source {
  readonly step: AssistantStep;
  readonly evidence: TransactionEvidence | null;
}

function isFailed(part: StepPartLike): boolean {
  return part.state === "output-error" || part.state === "output-denied";
}

function isFinished(part: StepPartLike): boolean {
  return part.state === "output-available" || isFailed(part);
}

/**
 * Renders nothing until at least one lookup has finished. It never opens by
 * itself: `open` only changes through the toggle button.
 */
export function ToolEvidencePanel({
  parts,
}: ToolEvidencePanelProps): React.JSX.Element | null {
  const bodyId = useId();
  const [open, setOpen] = useState(false);

  const { sources, summary, failedCount } = useMemo(() => {
    const toolParts = parts.filter(
      (p) => getPartToolName(p) !== null && isFinished(p)
    );
    const steps = deriveSteps(toolParts);
    const built: Source[] = steps.map((step, i) => {
      const part = toolParts[i];
      const toolName = getPartToolName(part);
      return {
        step,
        evidence:
          toolName !== null && part.state === "output-available"
            ? parseTransactionEvidence(toolName, part.output)
            : null,
      };
    });
    const failed = toolParts.filter(isFailed).length;
    const base = buildEvidenceSummary(finishedLookups(parts), getStepDoneLabel);
    return {
      sources: built,
      summary: base ?? (failed > 0 ? "A lookup did not finish" : null),
      failedCount: failed,
    };
  }, [parts]);

  if (sources.length === 0 || summary === null) return null;

  return (
    <section className="bk-provenance" aria-label="How I got this">
      <button
        type="button"
        className="bk-provenance-toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="bk-provenance-title">
          How I got this <ChevronDown aria-hidden="true" />
        </span>
        <span className="bk-provenance-sum">{summary}</span>
      </button>

      {failedCount > 0 ? (
        <p className="bk-provenance-note bk-provenance-note--warning">
          <TriangleAlert aria-hidden="true" />
          <span>
            {failedCount === 1
              ? "This answer may be missing data from one lookup."
              : `This answer may be missing data from ${failedCount} lookups.`}
          </span>
        </p>
      ) : null}

      <div id={bodyId} className="bk-provenance-body" hidden={!open}>
        {sources.map(({ step, evidence }) => (
          <div key={step.id} className="bk-provenance-source">
            <StepList steps={[step]} label={step.label} />
            {evidence && evidence.rows.length > 0 ? (
              <EvidenceTable evidence={evidence} caption={step.label} />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
