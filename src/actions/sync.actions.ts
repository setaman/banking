"use server";

import { loadCredentials } from "@/config/credentials";
import { getAdapter, registerAdapter } from "@/lib/banking/adapters";
import { dkbAdapter } from "@/lib/banking/adapters/dkb";
import { syncBank } from "@/lib/banking/sync";
import { getDb, invalidateDbCache, getDbMode } from "@/lib/db";
import { DB_PATHS } from "@/lib/db/storage";
import type { OperationResult } from "@/lib/db/backup";
import type { SyncMetadata } from "@/lib/banking/types";
import { DatabaseSchema } from "@/lib/db/schema";
import { copyFile, readFile } from "fs/promises";
import { revalidatePath } from "next/cache";

// Register adapters on module load
registerAdapter(dkbAdapter);

export async function triggerSync(
  institutionId: string = "dkb"
): Promise<SyncMetadata> {
  // Prevent sync in demo mode
  if ((await getDbMode()) === "demo") {
    return {
      institutionId,
      lastSyncAt: new Date().toISOString(),
      accountsSynced: 0,
      transactionsFetched: 0,
      newTransactions: 0,
      status: "error",
      error: "Cannot sync in demo mode. Disable demo mode first.",
    };
  }

  const config = loadCredentials();

  if (!config) {
    return {
      institutionId,
      lastSyncAt: new Date().toISOString(),
      accountsSynced: 0,
      transactionsFetched: 0,
      newTransactions: 0,
      status: "error",
      error: "No banking.config.json found. Create one in the project root.",
    };
  }

  const adapter = getAdapter(institutionId);
  if (!adapter) {
    return {
      institutionId,
      lastSyncAt: new Date().toISOString(),
      accountsSynced: 0,
      transactionsFetched: 0,
      newTransactions: 0,
      status: "error",
      error: `No adapter registered for institution: ${institutionId}`,
    };
  }

  const credentialKey = institutionId as "dkb" | "deutscheBank";
  const credentials = config[credentialKey];
  if (!credentials) {
    return {
      institutionId,
      lastSyncAt: new Date().toISOString(),
      accountsSynced: 0,
      transactionsFetched: 0,
      newTransactions: 0,
      status: "error",
      error: `No credentials found for ${institutionId} in banking.config.json`,
    };
  }

  const result = await syncBank(adapter, credentials);

  // Invalidate cache to ensure fresh data on next read
  invalidateDbCache();

  // Revalidate all paths to refresh UI
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/insights");
  revalidatePath("/sync-history");

  return result;
}

export async function getSyncStatus(): Promise<{
  lastSyncAt: string | null;
  syncHistory: SyncMetadata[];
  hasCredentials: boolean;
}> {
  const db = await getDb();
  const config = loadCredentials();

  const successfulSyncs = db.data.syncHistory
    .filter((s) => s.status === "success")
    .sort((a, b) => b.lastSyncAt.localeCompare(a.lastSyncAt));

  return {
    lastSyncAt: successfulSyncs[0]?.lastSyncAt ?? null,
    syncHistory: db.data.syncHistory.slice(-10), // Last 10 syncs
    hasCredentials: !!config,
  };
}

/** Every stored sync run, newest first (the Sync history page). */
export async function getSyncHistory(): Promise<SyncMetadata[]> {
  const db = await getDb();
  return [...db.data.syncHistory].sort((a, b) =>
    b.lastSyncAt.localeCompare(a.lastSyncAt)
  );
}

export async function restoreFromBackup(): Promise<OperationResult> {
  // Prevent restore in demo mode — same guard as triggerSync
  if ((await getDbMode()) === "demo") {
    return { success: false, error: "Cannot restore in demo mode." };
  }

  try {
    const mode = await getDbMode();
    const targetPath = DB_PATHS[mode];
    const backupPath = DB_PATHS.backup;

    // Invalidate cache before overwriting to prevent stale writes
    invalidateDbCache();

    // Validate backup file against DB schema before restoring
    const raw = await readFile(backupPath, "utf-8");
    const parsed = DatabaseSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return {
        success: false,
        error: "Backup file is corrupted or has invalid schema.",
      };
    }

    await copyFile(backupPath, targetPath);
    invalidateDbCache();

    revalidatePath("/");
    revalidatePath("/transactions");
    revalidatePath("/insights");

    return { success: true };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { success: false, error: "No backup file found." };
    }
    console.error("[Restore] Failed to restore from backup:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
