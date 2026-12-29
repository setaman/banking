"use client";

import * as React from "react";
import { triggerSync, getSyncStatus } from "@/actions/sync.actions";
import { useDemoMode } from "@/contexts/demo-context";
import type { SyncMetadata } from "@/lib/banking/types";

type SyncStatus = "idle" | "syncing" | "success" | "error";

interface SyncContextValue {
  lastSyncAt: Date | null;
  isSyncing: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncResult: SyncMetadata | null;
  syncHistory: SyncMetadata[];
  /**
   * Goes up after every sync that stored data (success or partial). Client
   * pages that load data in effects list it as a dependency to reload.
   */
  dataVersion: number;
  /** The cookie is passed straight to the action and never kept here. */
  triggerManualSync: (cookie: string) => Promise<SyncMetadata>;
  refreshSyncStatus: () => Promise<void>;
}

const SyncContext = React.createContext<SyncContextValue | undefined>(
  undefined
);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [lastSyncAt, setLastSyncAt] = React.useState<Date | null>(null);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>("idle");
  const [syncError, setSyncError] = React.useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] =
    React.useState<SyncMetadata | null>(null);
  const [syncHistory, setSyncHistory] = React.useState<SyncMetadata[]>([]);
  const [dataVersion, setDataVersion] = React.useState(0);

  const refreshSyncStatus = React.useCallback(async () => {
    try {
      const status = await getSyncStatus();
      setLastSyncAt(status.lastSyncAt ? new Date(status.lastSyncAt) : null);
      setSyncHistory(status.syncHistory);
    } catch (error) {
      console.error("Failed to fetch sync status:", error);
    }
  }, []);

  const { isDemoMode } = useDemoMode();

  // Initialize sync status on mount and whenever the data mode flips
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    void refreshSyncStatus();
  }, [refreshSyncStatus, isDemoMode]);

  const triggerManualSync = React.useCallback(
    async (cookie: string): Promise<SyncMetadata> => {
      setIsSyncing(true);
      setSyncStatus("syncing");
      setSyncError(null);

      try {
        const result = await triggerSync({ cookie, institutionId: "dkb" });
        setLastSyncResult(result);
        // A partial sync shows as an error below, but it did store data.
        if (result.status !== "error") setDataVersion((v) => v + 1);

        if (result.status === "success") {
          setSyncStatus("success");
          setLastSyncAt(new Date(result.lastSyncAt));

          // Reset to idle after 3 seconds
          setTimeout(() => setSyncStatus("idle"), 3000);
        } else {
          setSyncStatus("error");
          setSyncError(result.error ?? "Sync failed");
        }

        return result;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Sync failed";
        setSyncStatus("error");
        setSyncError(errorMessage);

        return {
          institutionId: "dkb",
          lastSyncAt: new Date().toISOString(),
          accountsSynced: 0,
          transactionsFetched: 0,
          newTransactions: 0,
          status: "error",
          error: errorMessage,
        };
      } finally {
        // Failed runs are recorded too. Reloaded before the syncing state
        // ends, so the previous run is never shown as the latest one.
        await refreshSyncStatus();
        setIsSyncing(false);
      }
    },
    [refreshSyncStatus]
  );

  const value = React.useMemo(
    () => ({
      lastSyncAt,
      isSyncing,
      syncStatus,
      syncError,
      lastSyncResult,
      syncHistory,
      dataVersion,
      triggerManualSync,
      refreshSyncStatus,
    }),
    [
      lastSyncAt,
      isSyncing,
      syncStatus,
      syncError,
      lastSyncResult,
      syncHistory,
      dataVersion,
      triggerManualSync,
      refreshSyncStatus,
    ]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const context = React.useContext(SyncContext);
  if (context === undefined) {
    throw new Error("useSync must be used within a SyncProvider");
  }
  return context;
}
