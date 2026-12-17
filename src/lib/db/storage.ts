import { join } from "path";

const DATA_DIR = join(process.cwd(), "data");

export const DB_PATHS = {
  /** The real database (lowdb 8, JSON Lines). */
  real: join(DATA_DIR, "db.jsonl"),
  /** Snapshot taken before each sync (one JSON line, same format). */
  backup: join(DATA_DIR, "db-backup.jsonl"),
  /** The real database as written by lowdb 7 (a single JSON document). */
  legacyReal: join(DATA_DIR, "db.json"),
  /** The legacy file after a successful migration. Never deleted. */
  legacyRealBackup: join(DATA_DIR, "db.json.lowdb7-backup"),
  /** The pre-sync backup as written by lowdb 7. Read only, for restores. */
  legacyBackup: join(DATA_DIR, "db-backup.json"),
} as const;

export type DbMode = "real" | "demo";
