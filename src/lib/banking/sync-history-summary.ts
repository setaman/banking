/**
 * Figures for the Sync history page (spec 9.7), derived from the stored run
 * records. Pure: pass `now` in so server and client agree.
 */
import type { SyncMetadata } from "@/lib/banking/types";

export type RunStatus = SyncMetadata["status"];

const DAY_MS = 86_400_000;
/** Marks in the run strip. */
export const STRIP_RUNS = 24;
/** Summary window in days. */
export const WINDOW_DAYS = 30;

export interface SyncHistorySummary {
  /** Newest successful run overall (not only in the window), if any. */
  readonly lastSuccess: SyncMetadata | null;
  /** Runs in the last 30 days. */
  readonly total: number;
  readonly succeeded: number;
  /** Zero when no record in the window is partial. */
  readonly partial: number;
  readonly failed: number;
  /** Succeeded / total in percent; null without runs in the window. */
  readonly successRate: number | null;
  /** New transactions over the window (failed runs add nothing). */
  readonly newTransactions: number;
  /** The last 24 runs in the window, oldest first. */
  readonly strip: readonly { status: RunStatus; at: string }[];
  /** ISO time of the first and last strip mark. */
  readonly stripFrom: string | null;
  readonly stripTo: string | null;
  /** Window start (ISO), 29 days before `now` so it spans 30 calendar days. */
  readonly windowStart: string;
  /** Some record carries `durationMs`: show the Duration column. */
  readonly hasDuration: boolean;
}

export function summarizeSyncHistory(
  runs: readonly SyncMetadata[],
  now: Date
): SyncHistorySummary {
  const sorted = [...runs].sort((a, b) =>
    b.lastSyncAt.localeCompare(a.lastSyncAt)
  );
  const start = new Date(now.getTime() - (WINDOW_DAYS - 1) * DAY_MS);
  start.setHours(0, 0, 0, 0);
  const inWindow = sorted.filter((r) => new Date(r.lastSyncAt) >= start);

  const succeeded = inWindow.filter((r) => r.status === "success").length;
  const partial = inWindow.filter((r) => r.status === "partial").length;
  const failed = inWindow.filter((r) => r.status === "error").length;
  const stripRuns = inWindow.slice(0, STRIP_RUNS).reverse();

  return {
    lastSuccess: sorted.find((r) => r.status === "success") ?? null,
    total: inWindow.length,
    succeeded,
    partial,
    failed,
    successRate: inWindow.length ? (succeeded / inWindow.length) * 100 : null,
    newTransactions: inWindow.reduce(
      (sum, r) => sum + (r.status === "error" ? 0 : r.newTransactions),
      0
    ),
    strip: stripRuns.map((r) => ({ status: r.status, at: r.lastSyncAt })),
    stripFrom: stripRuns[0]?.lastSyncAt ?? null,
    stripTo: stripRuns[stripRuns.length - 1]?.lastSyncAt ?? null,
    windowStart: start.toISOString(),
    hasDuration: sorted.some((r) => r.durationMs !== undefined),
  };
}

/** "1 min ago", "5 hours ago", "yesterday", "3 days ago". */
export function formatRelative(iso: string, now: Date): string {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** "28 Nov 2026, 14:32" in local time. */
export function formatRunTime(iso: string): string {
  const d = new Date(iso);
  const month = d.toLocaleString("en-GB", { month: "short" });
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${month} ${d.getFullYear()}, ${hh}:${mm}`;
}

/** Provider name for a record's institution id. */
export function institutionLabel(id: string): string {
  if (id === "dkb") return "DKB";
  if (id === "demo") return "Demo data";
  return id;
}
