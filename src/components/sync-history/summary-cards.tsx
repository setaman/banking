import { Panel } from "@/components/shared/panel";
import { formatPercent } from "@/lib/format";
import {
  formatRelative,
  formatRunTime,
  institutionLabel,
  type SyncHistorySummary,
} from "@/lib/banking/sync-history-summary";

import { RunStrip } from "./run-strip";

/** Percentage with the "%" de-emphasised (spec 5). */
function RateValue({ rate }: { rate: number }): React.JSX.Element {
  const [num, unit] = formatPercent(rate).split(/\s(?=%)/);
  return (
    <>
      {num}
      <span className="bk-frac"> {unit}</span>
    </>
  );
}

/** Three summary cards for the last 30 days (spec 9.7). */
export function SummaryCards({
  summary,
  now,
}: {
  summary: SyncHistorySummary;
  now: Date;
}): React.JSX.Element {
  const { lastSuccess, total, succeeded, partial, failed } = summary;
  const breakdown =
    `${succeeded} of ${total} succeeded` +
    (partial ? `, ${partial} partial` : "") +
    (failed ? `, ${failed} failed` : "");

  return (
    <div className="bk-sh-stats">
      <Panel as="div" className="bk-sh-figure">
        <div className="bk-stat-label">Last successful sync</div>
        {lastSuccess ? (
          <>
            <div className="bk-sh-value">
              {formatRelative(lastSuccess.lastSyncAt, now)}
            </div>
            <div className="bk-sh-sub">
              {formatRunTime(lastSuccess.lastSyncAt)},{" "}
              {institutionLabel(lastSuccess.institutionId)}
            </div>
          </>
        ) : (
          <>
            <div className="bk-sh-value">None yet</div>
            <div className="bk-sh-sub">No run has succeeded so far.</div>
          </>
        )}
      </Panel>
      <Panel as="div" className="bk-sh-figure">
        <div className="bk-stat-label">Successful runs</div>
        {summary.successRate !== null ? (
          <>
            <div className="bk-sh-value">
              <RateValue rate={summary.successRate} />
            </div>
            <div className="bk-sh-sub">Last 30 days: {breakdown}</div>
            <RunStrip strip={summary.strip} />
          </>
        ) : (
          <>
            <div className="bk-sh-value">–</div>
            <div className="bk-sh-sub">No runs in the last 30 days.</div>
          </>
        )}
      </Panel>
      <Panel as="div" className="bk-sh-figure">
        <div className="bk-stat-label">New transactions</div>
        <div className="bk-sh-value">
          {summary.newTransactions.toLocaleString("de-DE")}
        </div>
        <div className="bk-sh-sub">
          Last 30 days. Bookings already stored are skipped.
        </div>
      </Panel>
    </div>
  );
}
