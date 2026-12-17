import { randomUUID } from "crypto";
import { mkdir, readFile, rename, writeFile } from "fs/promises";
import { dirname } from "path";

import { DatabaseSchema } from "./schema";
import type { Database } from "./schema";
import { DB_PATHS } from "./storage";
import { getDb, getDbMode } from "./index";

/** Structured result for backup/restore operations. */
export interface OperationResult {
  success: boolean;
  error?: string;
}

/**
 * Snapshots the real database to `data/db-backup.jsonl` before a sync: one
 * JSON line holding the whole state (a valid database file by itself),
 * written to a temp file and renamed, so a crash never leaves half a backup.
 * Non-throwing: backup failure should not block sync.
 */
export async function createBackup(): Promise<OperationResult> {
  // Demo data lives in memory only: nothing to back up.
  if ((await getDbMode()) === "demo") return { success: true };

  const backupPath = DB_PATHS.backup;
  try {
    const db = await getDb("real");
    await mkdir(dirname(backupPath), { recursive: true });
    const tmp = `${backupPath}.${process.pid}.${randomUUID()}.tmp`;
    await writeFile(tmp, `${JSON.stringify(db.data)}\n`, "utf8");
    await rename(tmp, backupPath);
    return { success: true };
  } catch (error) {
    console.error("[Backup] Failed to create backup:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Reads and validates the latest backup: `db-backup.jsonl`, or the
 * `db-backup.json` a lowdb 7 install left behind.
 */
export async function loadBackup(): Promise<
  { success: true; data: Database } | { success: false; error: string }
> {
  let raw: string | undefined;
  let isLines = true;
  for (const path of [DB_PATHS.backup, DB_PATHS.legacyBackup]) {
    try {
      raw = await readFile(path, "utf8");
      isLines = path === DB_PATHS.backup;
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  if (raw === undefined) {
    return { success: false, error: "No backup file found." };
  }

  try {
    // A .jsonl snapshot is one line; the legacy .json is one document.
    const rawBackup: unknown = JSON.parse(
      isLines ? raw.split("\n", 1)[0] : raw
    );
    const parsed = DatabaseSchema.safeParse(rawBackup);
    // The parse is only a gate: restore the raw object so unknown fields
    // survive (as in the migration), with defaults for missing keys.
    if (parsed.success) {
      return {
        success: true,
        data: { ...parsed.data, ...(rawBackup as object) } as Database,
      };
    }
  } catch {
    // Falls through to the shared error below.
  }
  return {
    success: false,
    error: "Backup file is corrupted or has invalid schema.",
  };
}
