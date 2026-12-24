import { existsSync, readFileSync, renameSync, rmSync } from "fs";

import { open } from "lowdb";
import type { Db } from "lowdb";

import { isStorageRefusal } from "./errors";
import { DEFAULT_DB } from "./schema";
import type { Database } from "./schema";
import { DB_PATHS } from "./storage";

/**
 * Raised when the lowdb 7 file (`data/db.json`) cannot be migrated. The old
 * file is never modified in that case; the message says what to do.
 */
export class DbMigrationError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DbMigrationError";
  }
}

export const COLLECTIONS = [
  "accounts",
  "transactions",
  "balances",
  "syncHistory",
] as const;

function counts(data: Record<string, unknown>): Record<string, number> {
  const result: Record<string, number> = {};
  for (const key of COLLECTIONS) {
    const value = data[key];
    result[key] = Array.isArray(value) ? value.length : 0;
  }
  return result;
}

/** A free name for the post-migration backup: never overwrites a file. */
function freeBackupPath(): string {
  let candidate: string = DB_PATHS.legacyRealBackup;
  for (let i = 1; existsSync(/* turbopackIgnore: true */ candidate); i++) {
    candidate = `${DB_PATHS.legacyRealBackup}.${i}`;
  }
  return candidate;
}

/**
 * One-time migration from lowdb 7 (`data/db.json`) to lowdb 8
 * (`data/db.jsonl`). Synchronous on purpose, so two concurrent requests in the
 * same process cannot interleave (the caller caches the result on
 * `globalThis`).
 *
 * Flow:
 * 1. `db.jsonl` exists, or there is no `db.json`: nothing to do (`undefined`).
 * 2. Read and validate `db.json`. If it is not valid JSON or fails the schema,
 *    throw `DbMigrationError` and leave the file untouched.
 * 3. Create `db.jsonl` from the file's own JSON (not the zod output, which
 *    would drop unknown fields; zod only fills missing top-level keys).
 * 4. Verify the new file's data equals the source and the record counts match.
 *    On a mismatch the new (partial) file is removed and an error is thrown;
 *    the old file is still untouched.
 * 5. Only then rename `db.json` to `db.json.lowdb7-backup`.
 *
 * Returns the open database when a migration happened, so the caller does not
 * open the same file twice.
 */
export function migrateLegacyDb(): Db<Database> | undefined {
  if (!existsSync(DB_PATHS.legacyReal)) return undefined;
  if (existsSync(DB_PATHS.real)) {
    // A blank db.jsonl (0 bytes or whitespace) holds no data: it is not a
    // finished migration. Remove it and migrate from db.json.
    if (readFileSync(DB_PATHS.real, "utf8").trim() !== "") return undefined;
    rmSync(DB_PATHS.real);
  }

  const legacy = DB_PATHS.legacyReal;
  const refuse = (reason: string, cause?: unknown): never => {
    console.error(
      `[DB] Migration of ${legacy} refused: ${reason}`,
      cause ?? ""
    );
    throw new DbMigrationError(
      `The saved data in data/db.json could not be upgraded (${reason}). ` +
        "The file has not been changed. Restore a good copy of it " +
        "(for example data/db-backup.json) or move it away to start empty.",
      { cause }
    );
  };

  let text: string;
  let raw: unknown;
  try {
    text = readFileSync(legacy, "utf8");
    raw = JSON.parse(text);
  } catch (error) {
    return refuse("it is not valid JSON", error);
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return refuse("it does not hold a database object");
  }

  // Lenient on purpose: the old app never validated this file, so per-record
  // formats are not checked. Only the shape the app relies on is.
  const data = raw as Record<string, unknown>;
  for (const key of COLLECTIONS) {
    if (key in data && !Array.isArray(data[key])) {
      return refuse(`"${key}" is not a list`);
    }
  }
  if ("meta" in data && (typeof data.meta !== "object" || !data.meta)) {
    return refuse('"meta" is not an object');
  }

  // The file's own data, plus defaults for top-level keys it lacks.
  const source = { ...structuredClone(DEFAULT_DB), ...data } as Database;
  const sourceCounts = counts(source as unknown as Record<string, unknown>);
  const sourceJson = JSON.stringify(source);

  let db: Db<Database> | undefined;
  try {
    db = open<Database>(DB_PATHS.real, source);
    const migratedCounts = counts(
      db.data as unknown as Record<string, unknown>
    );
    const same =
      JSON.stringify(db.data) === sourceJson &&
      COLLECTIONS.every((k) => migratedCounts[k] === sourceCounts[k]);
    if (!same) {
      throw new Error(
        `record counts differ (source ${JSON.stringify(sourceCounts)}, ` +
          `new ${JSON.stringify(migratedCounts)})`
      );
    }
  } catch (error) {
    // Our own half-made file only; never the user's data.
    try {
      db?.close();
      rmSync(DB_PATHS.real, { force: true });
    } catch {
      // Best effort.
    }
    if (error instanceof DbMigrationError) throw error;
    if (isStorageRefusal(error)) {
      throw error; // Storage is read-only or full: the caller falls back.
    }
    return refuse(
      error instanceof Error ? error.message : "verification failed",
      error
    );
  }

  // Verified: keep the old file under a new name (never deleted).
  try {
    renameSync(legacy, freeBackupPath());
  } catch (error) {
    // db.jsonl is complete and verified; a leftover db.json is harmless
    // because db.jsonl now takes precedence. Report, do not fail.
    console.error("[DB] Could not rename the old data/db.json:", error);
  }
  console.log(
    `[DB] Migrated data/db.json to data/db.jsonl (${JSON.stringify(sourceCounts)}).`
  );
  return db;
}

/**
 * Guards against silently showing nothing: when `db.jsonl` holds an empty
 * database while a non-empty `db.json` sits next to it, refuse (the user sees
 * the banner) instead of serving an empty dashboard. Never touches either file.
 */
export function assertNotEmptyOverLegacy(db: Db<Database>): void {
  if (!existsSync(DB_PATHS.legacyReal)) return;
  const current = counts(db.data as unknown as Record<string, unknown>);
  if (COLLECTIONS.some((k) => current[k] > 0)) return;
  let legacy: Record<string, number>;
  try {
    legacy = counts(JSON.parse(readFileSync(DB_PATHS.legacyReal, "utf8")));
  } catch {
    return; // Unreadable legacy file: nothing we can compare against.
  }
  if (COLLECTIONS.every((k) => legacy[k] === 0)) return;
  db.close();
  throw new DbMigrationError(
    "data/db.jsonl is empty, but data/db.json still holds records. " +
      "Nothing has been changed. Move data/db.jsonl away to migrate " +
      "data/db.json again, or move data/db.json away to keep an empty database."
  );
}
