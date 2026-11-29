import Link from "next/link";
import { Clock } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/shared/panel";
import { SyncButton } from "@/components/sync-button";
import { Button } from "@/components/ui/button";
import { summarizeSyncHistory } from "@/lib/banking/sync-history-summary";
import type { SyncMetadata } from "@/lib/banking/types";
import { formatDate, formatDayMonth } from "@/lib/format";

import { RunsTable } from "./runs-table";
import { SummaryCards } from "./summary-cards";

/** Whole Sync history page content (spec 9.7). `runs` in any order. */
export function SyncHistoryView({
  runs,
  nowIso,
}: {
  runs: readonly SyncMetadata[];
  nowIso: string;
}): React.JSX.Element {
  const now = new Date(nowIso);
  const sorted = [...runs].sort((a, b) =>
    b.lastSyncAt.localeCompare(a.lastSyncAt)
  );
  const summary = summarizeSyncHistory(sorted, now);
  const rangeLabel = `${formatDayMonth(new Date(summary.windowStart))} to ${formatDate(now)}`;

  return (
    <>
      <PageHeader
        title="Sync history"
        description="Every sync with your bank, newest first. Failed runs keep their error so you can see what went wrong."
        actions={
          sorted.length > 0 ? <SyncButton placement="header" /> : undefined
        }
      />
      {sorted.length === 0 ? (
        <Panel as="div">
          <EmptyState
            level="page"
            icon={Clock}
            title="No syncs yet"
            description="Connect your bank in Settings, then run your first sync. Each run will be listed here with its result."
            action={
              <Button asChild>
                <Link href="/settings">Connect your bank</Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <>
          <SummaryCards summary={summary} now={now} />
          <RunsTable
            runs={sorted}
            nowIso={nowIso}
            rangeLabel={rangeLabel}
            hasDuration={summary.hasDuration}
          />
        </>
      )}
    </>
  );
}
