"use server";

import { getAdapter, registerAdapter } from "@/lib/banking/adapters";
import { dkbAdapter } from "@/lib/banking/adapters/dkb";
import { syncBank } from "@/lib/banking/sync";
import { getDb, getDbMode, replaceAll, toPlain, updateDb } from "@/lib/db";
import { loadBackup } from "@/lib/db/backup";
import type { OperationResult } from "@/lib/db/backup";
import {
  COOKIE_REQUIRED_ERROR,
  SyncRequestSchema,
  type BankCredentials,
  type SyncMetadata,
  type SyncRequest,
} from "@/lib/banking/types";
import { revalidatePath } from "next/cache";

// Register adapters on module load
registerAdapter(dkbAdapter);

/**
 * Runs one sync. The cookie is per-request input: it is used in memory for
 * this sync only and is never stored, logged or put into errors/history.
 */
export async function triggerSync(input: SyncRequest): Promise<SyncMetadata> {
  const rawInstitution =
    typeof input?.institutionId === "string" && input.institutionId.trim()
      ? input.institutionId.trim()
      : "dkb";

  const failure = (error: string): SyncMetadata => ({
    institutionId: rawInstitution,
    lastSyncAt: new Date().toISOString(),
    accountsSynced: 0,
    transactionsFetched: 0,
    newTransactions: 0,
    status: "error",
    error,
  });

  // Prevent sync in demo mode
  if ((await getDbMode()) === "demo") {
    return failure("Cannot sync in demo mode. Disable demo mode first.");
  }

  const parsed = SyncRequestSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return failure(COOKIE_REQUIRED_ERROR);
  }

  const { institutionId, cookie } = parsed.data;

  const adapter = getAdapter(institutionId);
  if (!adapter) {
    return failure(`No adapter registered for institution: ${institutionId}`);
  }

  const credentials: BankCredentials = { cookie };

  const result = await syncBank(adapter, credentials);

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
}> {
  const db = await getDb();

  const successfulSyncs = db.data.syncHistory
    .filter((s) => s.status === "success")
    .sort((a, b) => b.lastSyncAt.localeCompare(a.lastSyncAt));

  return {
    lastSyncAt: successfulSyncs[0]?.lastSyncAt ?? null,
    syncHistory: toPlain(db.data.syncHistory.slice(-10)), // Last 10 syncs
  };
}

/** Every stored sync run, newest first (the Sync history page). */
export async function getSyncHistory(): Promise<SyncMetadata[]> {
  const db = await getDb();
  return toPlain([...db.data.syncHistory]).sort((a, b) =>
    b.lastSyncAt.localeCompare(a.lastSyncAt)
  );
}

export async function restoreFromBackup(): Promise<OperationResult> {
  // Prevent restore in demo mode — same guard as triggerSync
  if ((await getDbMode()) === "demo") {
    return { success: false, error: "Cannot restore in demo mode." };
  }

  try {
    // Validate the backup against the DB schema before restoring
    const backup = await loadBackup();
    if (!backup.success) return backup;

    // One durable, all-or-nothing replacement of the live database
    const restored = await updateDb("real", (draft) =>
      replaceAll(draft, backup.data)
    );
    if (!restored.success) return restored;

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
