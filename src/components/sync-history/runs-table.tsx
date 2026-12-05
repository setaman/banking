"use client";

import * as React from "react";
import Link from "next/link";
import { CircleCheck, Settings, TriangleAlert, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { LogBox } from "@/components/shared/log-box";
import { Pagination } from "@/components/shared/pagination";
import { Panel } from "@/components/shared/panel";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSyncErrorInfo } from "@/lib/banking/sync-error-map";
import {
  formatRelative,
  formatRunTime,
  institutionLabel,
} from "@/lib/banking/sync-history-summary";
import type { SyncMetadata } from "@/lib/banking/types";
import { formatDurationMs } from "@/lib/format";

const PAGE_SIZE = 12;

type Filter = "all" | "issues";

const STATUS: Record<
  SyncMetadata["status"],
  {
    label: string;
    variant: "positive" | "warning" | "negative";
    icon: LucideIcon;
  }
> = {
  success: { label: "Succeeded", variant: "positive", icon: CircleCheck },
  partial: { label: "Partial", variant: "warning", icon: TriangleAlert },
  error: { label: "Failed", variant: "negative", icon: XCircle },
};

function StatusBadge({
  status,
}: {
  status: SyncMetadata["status"];
}): React.JSX.Element {
  const { label, variant, icon: Icon } = STATUS[status];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden="true" />
      {label}
    </Badge>
  );
}

const rowKey = (r: SyncMetadata): string =>
  `${r.institutionId}-${r.lastSyncAt}`;

function count(n: number, failed: boolean): React.ReactNode {
  return failed ? (
    <span className="bk-sh-none" aria-label="none">
      –
    </span>
  ) : (
    n.toLocaleString("de-DE")
  );
}

/** Friendly wording plus the raw message for a run that was not clean. */
function runProblem(run: SyncMetadata): {
  title: string;
  description: string;
  raw: string | null;
  fixInSettings: boolean;
} | null {
  if (run.status === "success") return null;
  const accountErrors = run.accountErrors ?? [];
  if (run.status === "partial") {
    const names = accountErrors.map((e) => e.accountName);
    const one = names.length === 1;
    const raw =
      accountErrors.map((e) => `${e.accountName}: ${e.message}`).join("\n") ||
      run.error ||
      null;
    return {
      title:
        names.length > 1
          ? `${names.length} accounts could not be read`
          : one
            ? "One account could not be read"
            : "Some accounts could not be read",
      description: `${
        names.length
          ? `${names.join(", ")} could not be fetched`
          : "Part of the data could not be fetched"
      } and will be tried again on the next sync. The other accounts were updated.`,
      raw,
      fixInSettings: false,
    };
  }
  const info = getSyncErrorInfo(run.error ?? "");
  return {
    title: info.title,
    description: `${info.description} ${info.fix}`,
    raw: run.error ?? accountErrors.map((e) => e.message).join("\n") ?? null,
    fixInSettings: info.fixInSettings,
  };
}

function RunProblem({ run }: { run: SyncMetadata }): React.JSX.Element | null {
  const problem = runProblem(run);
  if (!problem) return null;
  return (
    <Callout
      tone={run.status === "partial" ? "warning" : "negative"}
      role="status"
      title={problem.title}
      description={problem.description}
      actions={
        problem.fixInSettings ? (
          <Button asChild size="sm" variant="secondary">
            <Link href="/settings">
              <Settings aria-hidden="true" />
              Open settings
            </Link>
          </Button>
        ) : undefined
      }
    >
      {problem.raw ? (
        <LogBox text={problem.raw} copyLabel="Copy error message" />
      ) : null}
    </Callout>
  );
}

interface RunsTableProps {
  /** Newest first. */
  runs: readonly SyncMetadata[];
  /** Server time, so relative texts match between server and client. */
  nowIso: string;
  /** Muted span next to the title, e.g. "30 Oct to 28 Nov 2026". */
  rangeLabel: string;
  /** Show the Duration column (some record carries `durationMs`). */
  hasDuration: boolean;
}

/** The Runs card (spec 9.7): filter, table or phone list, count pagination. */
export function RunsTable({
  runs,
  nowIso,
  rangeLabel,
  hasDuration,
}: RunsTableProps): React.JSX.Element {
  const now = React.useMemo(() => new Date(nowIso), [nowIso]);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [page, setPage] = React.useState(1);

  const issues = React.useMemo(
    () => runs.filter((r) => r.status !== "success"),
    [runs]
  );
  const shown = filter === "issues" ? issues : runs;
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const columns: DataTableColumn<SyncMetadata>[] = [
    {
      key: "when",
      header: "Started",
      cell: (r) => (
        <>
          <div className="bk-sh-when">{formatRunTime(r.lastSyncAt)}</div>
          <div className="bk-sh-when-sub">
            {institutionLabel(r.institutionId)},{" "}
            {formatRelative(r.lastSyncAt, now)}
          </div>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: 130,
      cell: (r) => <StatusBadge status={r.status} />,
    },
    ...(hasDuration
      ? [
          {
            key: "duration",
            header: "Duration",
            width: 100,
            align: "end" as const,
            cell: (r: SyncMetadata) =>
              r.durationMs !== undefined ? formatDurationMs(r.durationMs) : "–",
          },
        ]
      : []),
    {
      key: "accounts",
      header: "Accounts",
      width: 100,
      align: "end",
      cell: (r) => count(r.accountsSynced, r.status === "error"),
    },
    {
      key: "fetched",
      header: "Fetched",
      width: 100,
      align: "end",
      cell: (r) => count(r.transactionsFetched, r.status === "error"),
    },
    {
      key: "new",
      header: "New",
      width: 80,
      align: "end",
      cell: (r) => count(r.newTransactions, r.status === "error"),
    },
  ];

  const narrow = (
    <ul className="bk-sh-list" aria-label="Sync runs, newest first">
      {rows.map((r) => (
        <li key={rowKey(r)} className="bk-sh-li">
          <div className="bk-sh-li-top">
            <span className="bk-sh-when">{formatRunTime(r.lastSyncAt)}</span>
            <StatusBadge status={r.status} />
          </div>
          <div className="bk-sh-li-meta">
            {institutionLabel(r.institutionId)},{" "}
            {formatRelative(r.lastSyncAt, now)}
            {r.durationMs !== undefined
              ? `, took ${formatDurationMs(r.durationMs)}`
              : ""}
          </div>
          {r.status !== "error" ? (
            <div className="bk-sh-li-counts">
              <strong>{r.newTransactions.toLocaleString("de-DE")}</strong> new
              of {r.transactionsFetched.toLocaleString("de-DE")} fetched,{" "}
              {r.accountsSynced}{" "}
              {r.accountsSynced === 1 ? "account" : "accounts"}
            </div>
          ) : null}
          {r.status !== "success" ? (
            <div className="bk-sh-li-problem">
              <RunProblem run={r} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );

  return (
    <Panel className="bk-sh-card" aria-labelledby="sh-runs-title">
      <div className="bk-sh-head">
        <h2 className="bk-card-title" id="sh-runs-title">
          Runs
        </h2>
        <span className="bk-card-meta">{rangeLabel}</span>
        <SegmentedControl<Filter>
          aria-label="Show runs"
          value={filter}
          onValueChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All runs" },
            {
              value: "issues",
              label: `With errors (${issues.length})`,
              disabled: issues.length === 0,
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          level="panel"
          icon={CircleCheck}
          title="No runs with errors"
          description={`Every sync ${rangeLabel.replace(" to ", " and ")} went through.`}
        />
      ) : (
        <>
          <DataTable
            bleed={false}
            className="bk-sh-table"
            columns={columns}
            rows={rows}
            getRowKey={rowKey}
            caption="Sync runs, newest first"
            renderDetail={(r) =>
              r.status === "success" ? null : <RunProblem run={r} />
            }
            narrow={narrow}
          />
          <Pagination
            bleed={false}
            className="bk-sh-pagination"
            variant="count"
            page={current}
            pageCount={pageCount}
            onPageChange={setPage}
            count={`Showing ${rows.length} of ${shown.length} ${shown.length === 1 ? "run" : "runs"}`}
          />
        </>
      )}
    </Panel>
  );
}
