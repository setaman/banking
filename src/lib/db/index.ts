import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { Database, DEFAULT_DB } from "./schema";
import { DB_PATHS, DbMode } from "./storage";

/** Cookie holding the per-browser data mode ("demo"; absent means real). */
export const DEMO_COOKIE = "bk-demo-mode";

const instances: Partial<Record<DbMode, Low<Database>>> = {};
/** Fallback mode where no request (and so no cookie) exists: scripts, checks. */
let fallbackMode: DbMode = "real";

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

export async function getDb(mode?: DbMode): Promise<Low<Database>> {
  const resolved = mode ?? (await getDbMode());
  const cached = instances[resolved];
  if (cached) return cached;

  const adapter = new JSONFile<Database>(DB_PATHS[resolved]);
  const db = new Low<Database>(adapter, DEFAULT_DB);

  await db.read();

  if (!db.data) {
    db.data = { ...DEFAULT_DB };
    await db.write();
  }

  instances[resolved] = db;
  return db;
}

export function invalidateDbCache(): void {
  delete instances.real;
  delete instances.demo;
}

/** Sets the fallback mode for non-request contexts (scripts). */
export function setDbMode(mode: DbMode): void {
  if (mode !== fallbackMode) {
    fallbackMode = mode;
    invalidateDbCache();
  }
}

export async function resetDb(): Promise<void> {
  const db = await getDb();
  db.data = {
    ...DEFAULT_DB,
    meta: {
      ...DEFAULT_DB.meta,
      createdAt: new Date().toISOString(),
      lastModifiedAt: new Date().toISOString(),
    },
  };
  await db.write();
  invalidateDbCache();
}
