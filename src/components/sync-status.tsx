"use client";

import * as React from "react";
import { formatDistanceToNow } from "date-fns";
import { useSync } from "@/contexts/sync-context";
import { useDemoMode } from "@/contexts/demo-context";
import { cn } from "@/lib/utils";

/**
 * Sidebar sync line (spec 7.1): status dot plus text, e.g. "Synced 1 min ago".
 * Dot: green when synced, red on failure, muted when never synced or paused.
 */
export function SyncStatus() {
  const { lastSyncAt, isSyncing, syncStatus } = useSync();
  const { isDemoMode } = useDemoMode();
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  // Update relative time every minute
  React.useEffect(() => {
    const interval = setInterval(forceUpdate, 60000);
    return () => clearInterval(interval);
  }, []);

  let dot = "bg-positive";
  let label: string;

  if (isDemoMode) {
    dot = "bg-text-muted";
    label = "Demo data";
  } else if (isSyncing) {
    dot = "bg-text-muted animate-pulse";
    label = "Syncing...";
  } else if (syncStatus === "error") {
    dot = "bg-negative";
    label = "Sync failed";
  } else if (!lastSyncAt) {
    dot = "bg-text-muted";
    label = "Never synced";
  } else {
    label = `Synced ${formatDistanceToNow(lastSyncAt, { addSuffix: true })}`;
  }

  return (
    <span
      className="text-text-secondary flex items-center gap-2 text-xs"
      role="status"
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", dot)}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
