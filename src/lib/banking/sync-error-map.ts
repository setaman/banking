/**
 * Friendly wording for sync errors (spec 7.36). One mapping used by the sync
 * error dialog, the Settings failed callout and the Sync history error rows.
 * The raw message is always shown separately in a log box, never replaced.
 */

export type SyncErrorKind =
  | "network"
  | "session"
  | "cookie"
  | "server"
  | "demo"
  | "unknown";

export interface SyncErrorInfo {
  readonly kind: SyncErrorKind;
  /** Short problem statement, e.g. "Session expired". */
  readonly title: string;
  /** One sentence explaining what happened. */
  readonly description: string;
  /** What the person can do about it. */
  readonly fix: string;
  /** Whether the fix lives in Settings (shows a "Open Settings" action). */
  readonly fixInSettings: boolean;
}

const INFO: Record<SyncErrorKind, Omit<SyncErrorInfo, "kind">> = {
  network: {
    title: "Bank not reachable",
    description: "We could not reach the bank's servers.",
    fix: "Check your internet connection and try again.",
    fixInSettings: false,
  },
  session: {
    title: "Session expired",
    description: "The bank no longer accepts the session cookie.",
    fix: "Paste a fresh session cookie and sync again.",
    fixInSettings: false,
  },
  cookie: {
    title: "Session cookie needed",
    description: "A sync needs a session cookie, and none was provided.",
    fix: "Paste a session cookie from your bank to start the sync.",
    fixInSettings: false,
  },
  server: {
    title: "Bank system error",
    description: "The bank's server reported an internal error.",
    fix: "This is usually temporary. Try again in a few minutes.",
    fixInSettings: false,
  },
  demo: {
    title: "Demo data is on",
    description: "Syncing is paused while demo data is shown.",
    fix: "Turn off Demo data to sync your real bank.",
    fixInSettings: false,
  },
  unknown: {
    title: "Sync failed",
    description: "The sync stopped because of an unexpected error.",
    fix: "Try again. If it keeps failing, copy the technical details.",
    fixInSettings: false,
  },
};

/** Classify a raw error message. Order matters: most specific first. */
export function classifySyncError(error: string): SyncErrorKind {
  const err = error.toLowerCase();
  if (err.includes("demo")) return "demo";
  if (err.includes("cookie required")) return "cookie";
  if (
    err.includes("401") ||
    err.includes("403") ||
    err.includes("auth") ||
    err.includes("session") ||
    err.includes("cookie") ||
    err.includes("login") ||
    err.includes("expired")
  ) {
    return "session";
  }
  if (
    err.includes("network") ||
    err.includes("fetch") ||
    err.includes("connection") ||
    err.includes("econn") ||
    err.includes("enotfound") ||
    err.includes("timeout") ||
    err.includes("timed out")
  ) {
    return "network";
  }
  if (
    err.includes("500") ||
    err.includes("502") ||
    err.includes("503") ||
    err.includes("internal")
  ) {
    return "server";
  }
  return "unknown";
}

export function getSyncErrorInfo(error: string): SyncErrorInfo {
  const kind = classifySyncError(error);
  return { kind, ...INFO[kind] };
}
