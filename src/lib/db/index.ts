import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";

import { open } from "lowdb";
import type { Db } from "lowdb";

import { isStorageRefusal } from "./errors";
import {
  COLLECTIONS,
  DbMigrationError,
  assertNotEmptyOverLegacy,
  migrateLegacyDb,
} from "./migrate";
import { DEFAULT_DB } from "./schema";
import type { Database } from "./schema";
import { generateDemoData } from "./seed";
import { DB_PATHS } from "./storage";
import type { DbMode } from "./storage";

export { DbMigrationError };

/** Cookie holding the per-browser data mode ("demo"; absent means real). */
export const DEMO_COOKIE = "bk-demo-mode";

/** Shown when the host does not let the app write to its data directory. */
export const READ_ONLY_MESSAGE =
  "This deployment cannot save changes (its storage is read-only). " +
  "Run the app on your own computer to sync or edit real data.";

/** Structured outcome of a persistence attempt. */
export interface PersistResult {
  success: boolean;
  error?: string;
}

/**
 * The database handle. `db.data` is deeply read-only; every change goes
 * through `updateDb` (or `db.update`).
 */
export type DbHandle = Db<Database>;

interface CachedDb {
  db: DbHandle;
  /** Day the in-memory demo data was generated for (demo only). */
  day?: string;
  /**
   * True when the data directory cannot be written: the data is served from
   * memory and every change is refused with `READ_ONLY_MESSAGE`.
   */
  readOnly?: boolean;
}

interface DbGlobals {
  instances: Partial<Record<DbMode, CachedDb>>;
  fallbackMode: DbMode;
}

/**
 * lowdb refuses a second `open()` of the same file in one process, and Next's
 * dev server re-evaluates modules (HMR). The cache therefore lives on
 * `globalThis`, so a reloaded module reuses the open database.
 */
const globals = ((globalThis as { __bankingDb?: DbGlobals }).__bankingDb ??= {
  instances: {},
  /** Fallback mode where no request (and so no cookie) exists: scripts. */
  fallbackMode: "real",
});

/**
 * A plain, mutable deep copy of read-only database data. `db.data` is a live
 * read-only view: copy before returning it from an action (so callers can
 * sort or edit it and the RSC serializer sees plain objects).
 */
export function toPlain<T>(value: T): DeepMutable<T> {
  if (value === undefined) return undefined as DeepMutable<T>;
  return JSON.parse(JSON.stringify(value)) as DeepMutable<T>;
}

type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;

/** A fresh empty database. Never share `DEFAULT_DB` itself: its arrays mutate. */
function createEmptyDb(): Database {
  return structuredClone(DEFAULT_DB);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Resolves the data mode for the current request from the `bk-demo-mode`
 * cookie. Falls back to the process default when `cookies()` is unavailable
 * (scripts, checks outside a request scope) or the cookie is absent.
 */
export async function getDbMode(): Promise<DbMode> {
  try {
    const { cookies } = await import("next/headers");
    const value = (await cookies()).get(DEMO_COOKIE)?.value;
    if (value === "demo" || value === "real") return value;
  } catch {
    // Not in a request scope: use the fallback below.
  }
  return globals.fallbackMode;
}

/**
 * The demo database lives in memory only and is always generated from the
 * seed, anchored to today: history runs up to the current day, so the current
 * month holds a partial month of bookings. Generation is deterministic per
 * calendar day, so every server instance returns identical data and nothing
 * is read from or written to the filesystem.
 */
function loadDemoDb(): CachedDb {
  return { db: open(":memory:", generateDemoData()), day: today() };
}

/**
 * Reads `data/db.jsonl` without writing to its directory: lowdb replays the
 * journal when it opens a file, so open a copy in the temp directory.
 */
function readJournalCopy(): Database | undefined {
  if (!existsSync(DB_PATHS.real)) return undefined;
  const dir = mkdtempSync(join(tmpdir(), "banking-ro-"));
  const copy = join(dir, "db.jsonl");
  try {
    copyFileSync(DB_PATHS.real, copy);
    const db = open<Database>(copy, createEmptyDb());
    try {
      return toPlain(db.data) as Database;
    } finally {
      db.close();
    }
  } catch (error) {
    console.error("[DB] Could not read data/db.jsonl:", error);
    return undefined;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Data served from memory when the real file cannot be opened for writing. */
function loadReadOnlyDb(): CachedDb {
  let data: Database = readJournalCopy() ?? createEmptyDb();
  if (!existsSync(DB_PATHS.real)) {
    try {
      // A deployment may ship a (lowdb 7) db.json: still show it.
      if (existsSync(DB_PATHS.legacyReal)) {
        const raw = JSON.parse(readFileSync(DB_PATHS.legacyReal, "utf8"));
        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
          const merged = { ...data, ...raw } as Database;
          // Same shape check as the migration: bad collections fall back.
          for (const key of COLLECTIONS) {
            if (!Array.isArray(merged[key])) (merged[key] as unknown[]) = [];
          }
          data = merged;
        }
      }
    } catch {
      // Unreadable too: serve the empty default.
    }
  }
  return { db: open<Database>(":memory:", data), readOnly: true };
}

/**
 * Opens the real database (`data/db.jsonl`), first migrating a lowdb 7
 * `data/db.json` once. Fully synchronous, so concurrent requests cannot open
 * the file twice. A corrupt file or failed migration throws; only a
 * storage that refuses writes falls back to a read-only in-memory copy.
 */
function loadRealDb(): CachedDb {
  try {
    const migrated = migrateLegacyDb();
    if (migrated) return { db: migrated };
    mkdirSync(dirname(DB_PATHS.real), { recursive: true });
    const db = open<Database>(DB_PATHS.real, createEmptyDb());
    assertNotEmptyOverLegacy(db);
    return { db };
  } catch (error) {
    if (isStorageRefusal(error)) {
      console.error("[DB] Data directory is not writable:", error);
      return loadReadOnlyDb();
    }
    throw error;
  }
}

function closeQuietly(cached: CachedDb | undefined): void {
  try {
    cached?.db.close();
  } catch {
    // Already closed or in the middle of an update: nothing left to release.
  }
}

/**
 * Why the real database cannot be opened (corrupt file, refused migration),
 * or `null` when it is fine. The layout shows this to the user, because
 * production strips the text of server errors.
 */
export async function getDbProblem(): Promise<{
  message: string;
  details?: string;
} | null> {
  // Never open (or migrate) the user's file from a build worker.
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  try {
    getOpenDb("real");
    return null;
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    if (error instanceof DbMigrationError) return { message: details };
    return {
      message:
        "The saved data (data/db.jsonl) could not be read. " +
        "The file has not been changed.",
      details,
    };
  }
}

export async function getDb(mode?: DbMode): Promise<DbHandle> {
  const resolved = mode ?? (await getDbMode());
  return getOpenDb(resolved).db;
}

function getOpenDb(mode: DbMode): CachedDb {
  const cached = globals.instances[mode];
  // Generated demo data is pinned to a day; rebuild it when the day changes.
  if (cached && (mode !== "demo" || cached.day === today())) {
    return cached;
  }
  closeQuietly(cached);
  delete globals.instances[mode];

  const loaded = mode === "demo" ? loadDemoDb() : loadRealDb();
  globals.instances[mode] = loaded;
  return loaded;
}

/**
 * Closes and drops the cached real database so the next read reopens it from
 * disk. The in-memory demo database has no disk copy and is kept.
 */
export function invalidateDbCache(): void {
  closeQuietly(globals.instances.real);
  delete globals.instances.real;
}

/** Sets the fallback mode for non-request contexts (scripts). */
export function setDbMode(mode: DbMode): void {
  if (mode !== globals.fallbackMode) {
    globals.fallbackMode = mode;
    invalidateDbCache();
  }
}

/**
 * Applies a synchronous change to the database in one durable, all-or-nothing
 * step (nothing changes if `fn` throws). Failure is reported as a result
 * instead of thrown: a storage that refuses writes yields `READ_ONLY_MESSAGE`.
 */
export async function updateDb(
  fn: (draft: Database) => void
): Promise<PersistResult>;
export async function updateDb(
  mode: DbMode | undefined,
  fn: (draft: Database) => void
): Promise<PersistResult>;
export async function updateDb(
  modeOrFn: DbMode | undefined | ((draft: Database) => void),
  maybeFn?: (draft: Database) => void
): Promise<PersistResult> {
  const fn = typeof modeOrFn === "function" ? modeOrFn : maybeFn;
  const mode = typeof modeOrFn === "function" ? undefined : modeOrFn;
  if (!fn) return { success: false, error: "The data could not be saved." };

  const resolved = mode ?? (await getDbMode());
  let cached: CachedDb;
  try {
    cached = getOpenDb(resolved);
  } catch (error) {
    console.error("[DB] Could not open the database:", error);
    return { success: false, error: "The data could not be saved." };
  }
  if (cached.readOnly) return { success: false, error: READ_ONLY_MESSAGE };

  let callerError: unknown;
  try {
    cached.db.update((draft) => {
      try {
        fn(draft);
      } catch (error) {
        callerError = error;
        throw error;
      }
    });
    return { success: true };
  } catch (error) {
    if (callerError !== undefined) {
      const reason =
        callerError instanceof Error ? callerError.message : undefined;
      console.error("[DB] Update rejected:", reason ?? callerError);
      return {
        success: false,
        error: reason ?? "The data could not be saved.",
      };
    }
    console.error("[DB] Write failed:", error);
    // The file can no longer be trusted: reopen it on the next access.
    if (resolved === "real") invalidateDbCache();
    return {
      success: false,
      error: isStorageRefusal(error)
        ? READ_ONLY_MESSAGE
        : "The data could not be saved.",
    };
  }
}

/** Replaces every collection of `draft` with `data`. */
export function replaceAll(draft: Database, data: Database): void {
  draft.accounts = data.accounts;
  draft.transactions = data.transactions;
  draft.balances = data.balances;
  draft.syncHistory = data.syncHistory;
  draft.meta = data.meta;
}

export async function resetDb(): Promise<PersistResult> {
  const now = new Date().toISOString();
  return updateDb((draft) =>
    replaceAll(draft, {
      ...createEmptyDb(),
      meta: { ...DEFAULT_DB.meta, createdAt: now, lastModifiedAt: now },
    })
  );
}
