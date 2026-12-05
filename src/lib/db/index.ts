import { mkdir } from "fs/promises";
import { dirname } from "path";

import { Low, Memory } from "lowdb";
import { JSONFile } from "lowdb/node";

import { DEFAULT_DB } from "./schema";
import type { Database } from "./schema";
import { generateDemoData } from "./seed";
import { DB_PATHS } from "./storage";
import type { DbMode } from "./storage";

/** Cookie holding the per-browser data mode ("demo"; absent means real). */
export const DEMO_COOKIE = "bk-demo-mode";

/** Shown when the host does not let the app write to its data directory. */
const READ_ONLY_MESSAGE =
  "This deployment cannot save changes (its storage is read-only). " +
  "Run the app on your own computer to sync or edit real data.";

/** Structured outcome of a persistence attempt. */
export interface PersistResult {
  success: boolean;
  error?: string;
}

/** Thrown by `db.write()` on the real database when the disk refuses it. */
export class DbWriteError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DbWriteError";
  }
}

interface CachedDb {
  db: Low<Database>;
  /** Day the in-memory demo data was generated for (demo only). */
  day?: string;
}

const instances: Partial<Record<DbMode, CachedDb>> = {};
/** Fallback mode where no request (and so no cookie) exists: scripts, checks. */
let fallbackMode: DbMode = "real";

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
  return fallbackMode;
}

/**
 * Real database file adapter. Reading a missing file yields the default
 * (empty) data, never a write. Writing turns any filesystem refusal
 * (read-only host, permissions) into a `DbWriteError` with a clear message.
 */
function createRealAdapter(path: string): {
  read: () => Promise<Database | null>;
  write: (data: Database) => Promise<void>;
} {
  const file = new JSONFile<Database>(path);
  return {
    read: () => file.read(),
    write: async (data) => {
      try {
        await mkdir(dirname(path), { recursive: true });
        await file.write(data);
      } catch (error) {
        console.error("[DB] Write failed:", error);
        throw new DbWriteError(READ_ONLY_MESSAGE, { cause: error });
      }
    },
  };
}

/**
 * The demo database lives in memory only and is always generated from the
 * seed, anchored to today: history runs up to the current day, so the current
 * month holds a partial month of bookings. Generation is deterministic per
 * calendar day, so every server instance returns identical data and nothing
 * is read from or written to the filesystem (`data/db-demo.json` is ignored).
 */
async function loadDemoDb(): Promise<CachedDb> {
  const data = generateDemoData();
  const db = new Low<Database>(new Memory<Database>(), data);
  db.data = data;
  return { db, day: today() };
}

async function loadRealDb(): Promise<CachedDb> {
  const db = new Low<Database>(
    createRealAdapter(DB_PATHS.real),
    createEmptyDb()
  );
  // A missing db.json leaves the empty default in place: nothing is written.
  await db.read();
  return { db };
}

export async function getDb(mode?: DbMode): Promise<Low<Database>> {
  const resolved = mode ?? (await getDbMode());
  const cached = instances[resolved];
  // Generated demo data is pinned to a day; rebuild it when the day changes.
  if (cached && (resolved !== "demo" || cached.day === today())) {
    return cached.db;
  }

  const loaded = resolved === "demo" ? await loadDemoDb() : await loadRealDb();
  instances[resolved] = loaded;
  return loaded.db;
}

/**
 * Drops the cached real database so the next read reloads it from disk. The
 * in-memory demo database has no disk copy and is kept.
 */
export function invalidateDbCache(): void {
  delete instances.real;
}

/** Sets the fallback mode for non-request contexts (scripts). */
export function setDbMode(mode: DbMode): void {
  if (mode !== fallbackMode) {
    fallbackMode = mode;
    invalidateDbCache();
  }
}

/** Writes the database and reports failure as a result instead of throwing. */
export async function persistDb(db: Low<Database>): Promise<PersistResult> {
  try {
    await db.write();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof DbWriteError
          ? error.message
          : "The data could not be saved.",
    };
  }
}

export async function resetDb(): Promise<PersistResult> {
  const db = await getDb();
  db.data = {
    ...createEmptyDb(),
    meta: {
      ...DEFAULT_DB.meta,
      createdAt: new Date().toISOString(),
      lastModifiedAt: new Date().toISOString(),
    },
  };
  const result = await persistDb(db);
  invalidateDbCache();
  return result;
}
