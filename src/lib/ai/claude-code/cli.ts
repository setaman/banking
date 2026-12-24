import { execFile, spawn, type ChildProcess } from "child_process";
import { randomUUID } from "crypto";
import { z } from "zod";

import { resolveClaudeExecutable } from "@/lib/ai/claude-code/executable";

/**
 * Thin server-only wrapper around the local `claude` CLI: install/login
 * status and the `claude auth login` flow. Credentials never pass through
 * this module: the CLI stores its own login, and the only secret we handle is
 * the one-time login code the user pastes, which is written straight to the
 * CLI's stdin and never logged, stored or returned.
 */

const STATUS_TIMEOUT_MS = 5_000;
const LOGIN_URL_TIMEOUT_MS = 15_000;
const LOGIN_CODE_TIMEOUT_MS = 60_000;
/** A login the user never finishes is killed after this long. */
const LOGIN_MAX_LIFETIME_MS = 5 * 60_000;
const MAX_OUTPUT_CHARS = 16_000;
const MAX_CODE_CHARS = 4_096;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ClaudeCodeStatus {
  installed: boolean;
  version?: string;
  loggedIn: boolean;
  authMethod?: string;
}

export interface ClaudeCodeLoginStart {
  loginId: string;
  /** Sign-in page to open in a browser; absent if the CLI printed none in time. */
  url?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Environment for spawned CLI processes: only what the CLI needs to find its
 * binary, its own login/config and the network. Everything else (notably API
 * keys and the app's own secrets) is left out.
 */
const ENV_ALLOWLIST: readonly string[] = [
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "SHELL",
  "LANG",
  "LC_ALL",
  "TMPDIR",
  "TERM",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
  "XDG_STATE_HOME",
  "XDG_CACHE_HOME",
  "CLAUDE_CONFIG_DIR",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "http_proxy",
  "https_proxy",
  "no_proxy",
  "SSL_CERT_FILE",
  "NODE_EXTRA_CA_CERTS",
  "SYSTEMROOT",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
];

function restrictedEnv(): NodeJS.ProcessEnv {
  // Next's typings make NODE_ENV mandatory on ProcessEnv; it is not needed here.
  const env = {} as NodeJS.ProcessEnv;
  for (const key of ENV_ALLOWLIST) {
    const value = process.env[key];
    if (value !== undefined) {
      env[key] = value;
    }
  }
  return env;
}

interface ExecResult {
  stdout: string;
  /** Spawn error code (e.g. `ENOENT`) or numeric exit code. */
  errorCode?: string | number;
}

function run(bin: string, args: string[]): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(
      bin,
      args,
      {
        timeout: STATUS_TIMEOUT_MS,
        env: restrictedEnv(),
        maxBuffer: 256 * 1024,
        windowsHide: true,
      },
      (error, stdout) => {
        const code = error
          ? ((error as NodeJS.ErrnoException).code ?? 1)
          : undefined;
        resolve({ stdout: String(stdout ?? ""), errorCode: code });
      }
    );
  });
}

const AuthStatusSchema = z.object({
  loggedIn: z.boolean(),
  authMethod: z.string().trim().min(1).max(100).optional(),
});

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

/**
 * Checks whether the `claude` CLI is installed and logged in
 * (`--version`, then `auth status --json`; 5 s timeout each). Never throws.
 */
export async function readClaudeCodeStatus(
  executablePath?: string
): Promise<ClaudeCodeStatus> {
  const bin = resolveClaudeExecutable(executablePath);
  if (!bin) {
    return { installed: false, loggedIn: false };
  }

  const versionResult = await run(bin, ["--version"]);
  const version = versionResult.stdout.match(/\d+\.\d+\.\d+[\w.+-]*/)?.[0];
  if (versionResult.errorCode !== undefined && !version) {
    return { installed: false, loggedIn: false };
  }

  // A logged-out CLI may exit non-zero but still print the JSON, so the
  // output is parsed regardless of the exit code.
  const auth = await run(bin, ["auth", "status", "--json"]);
  let loggedIn = false;
  let authMethod: string | undefined;
  try {
    const parsed = AuthStatusSchema.safeParse(JSON.parse(auth.stdout));
    if (parsed.success) {
      loggedIn = parsed.data.loggedIn;
      authMethod = parsed.data.authMethod;
    }
  } catch {
    // Unparseable output (old CLI without `auth status`): treat as logged out.
  }

  return { installed: true, version, loggedIn, authMethod };
}

// ---------------------------------------------------------------------------
// Login flow
// ---------------------------------------------------------------------------

interface LoginSession {
  child: ChildProcess;
  bin: string;
  codeSubmitted: boolean;
  exited: Promise<void>;
  lifetimeTimer: NodeJS.Timeout;
}

/** Active logins, keyed by the opaque id handed to the UI. */
const loginSessions = new Map<string, LoginSession>();

// oxlint-disable-next-line no-control-regex -- ESC (0x1b) is the ANSI CSI introducer being stripped
const ANSI_RE = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
// oxlint-disable-next-line no-control-regex -- stop the URL at an ESC (0x1b) that begins an ANSI sequence
const LOGIN_URL_RE = /https:\/\/[^\s"'<>\u001b]+/g;
const ALLOWED_LOGIN_HOSTS: readonly string[] = [
  "claude.ai",
  "claude.com",
  "anthropic.com",
];

/**
 * Returns the first sign-in URL in `text` that passes the safety checks.
 * Output arrives in arbitrary pipe chunks, so a URL only counts as complete
 * once something follows it (a space or line break). Pass `complete: true`
 * when no more output will come (the process exited) to accept a URL that
 * ends the text.
 */
function extractLoginUrl(text: string, complete = false): string | undefined {
  const clean = text.replace(ANSI_RE, "");
  for (const match of clean.matchAll(LOGIN_URL_RE)) {
    if (!complete && match.index + match[0].length >= clean.length) {
      continue;
    }
    try {
      const url = new URL(match[0]);
      const host = url.hostname.toLowerCase();
      const allowed = ALLOWED_LOGIN_HOSTS.some(
        (h) => host === h || host.endsWith(`.${h}`)
      );
      if (
        url.protocol === "https:" &&
        allowed &&
        url.username === "" &&
        url.password === ""
      ) {
        return url.toString();
      }
    } catch {
      // Not a parseable URL; try the next candidate.
    }
  }
  return undefined;
}

function endLogin(loginId: string): void {
  const session = loginSessions.get(loginId);
  if (!session) {
    return;
  }
  clearTimeout(session.lifetimeTimer);
  loginSessions.delete(loginId);
  if (session.child.exitCode === null && !session.child.killed) {
    session.child.kill("SIGTERM");
  }
}

/**
 * Starts `claude auth login --claudeai` and waits up to 15 s for the sign-in
 * URL it prints. Only one login runs at a time; starting another ends the
 * previous one. Returns `null` if the CLI cannot be started or exits before
 * printing a sign-in link.
 */
export async function startClaudeCodeLoginProcess(
  executablePath?: string
): Promise<ClaudeCodeLoginStart | null> {
  const bin = resolveClaudeExecutable(executablePath);
  if (!bin) {
    return null;
  }

  for (const id of loginSessions.keys()) {
    endLogin(id);
  }

  const child = spawn(bin, ["auth", "login", "--claudeai"], {
    stdio: ["pipe", "pipe", "pipe"],
    env: restrictedEnv(),
    windowsHide: true,
  });

  const loginId = randomUUID();
  const exited = new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
    child.once("error", () => resolve());
  });
  const lifetimeTimer = setTimeout(
    () => endLogin(loginId),
    LOGIN_MAX_LIFETIME_MS
  );
  lifetimeTimer.unref();
  loginSessions.set(loginId, {
    child,
    bin,
    codeSubmitted: false,
    exited,
    lifetimeTimer,
  });
  // Drop the entry once the process is gone on its own.
  void exited.then(() => {
    if (loginSessions.get(loginId)?.child === child) {
      clearTimeout(lifetimeTimer);
      loginSessions.delete(loginId);
    }
  });

  let spawnFailed = false;
  child.once("error", () => {
    spawnFailed = true;
  });
  let exitedEarly = false;
  // Stdin errors (e.g. EPIPE after the CLI exits) must not crash the server.
  child.stdin?.on("error", () => {});

  const url = await new Promise<string | undefined>((resolve) => {
    let output = "";
    let settled = false;
    const finish = (value: string | undefined): void => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }
    };
    const onData = (chunk: Buffer): void => {
      if (output.length < MAX_OUTPUT_CHARS) {
        output = (output + chunk.toString("utf8")).slice(0, MAX_OUTPUT_CHARS);
      }
      const found = extractLoginUrl(output);
      if (found) {
        finish(found);
      }
    };
    child.stdout?.on("data", onData);
    child.stderr?.on("data", onData);
    void exited.then(() => {
      // The process is gone: no more output, so a URL ending the text is whole.
      exitedEarly = true;
      finish(extractLoginUrl(output, true));
    });
    const timer = setTimeout(() => finish(undefined), LOGIN_URL_TIMEOUT_MS);
  });

  // Spawn error, or `auth login` already quit (e.g. failed before printing a
  // link): there is no session left to wait on, so report a failed start.
  if (spawnFailed || exitedEarly) {
    endLogin(loginId);
    return null;
  }

  // Keep draining output so the child never blocks on a full pipe.
  child.stdout?.resume();
  child.stderr?.resume();

  return { loginId, url };
}

/**
 * Hands the one-time code from the sign-in page to the waiting CLI, waits for
 * it to finish, then re-reads the login status. The code can be submitted
 * once per login. Returns `null` if the login is unknown or already used.
 */
export async function submitClaudeCodeLoginCodeToProcess(
  loginId: string,
  code: string
): Promise<ClaudeCodeStatus | null> {
  const session = loginSessions.get(loginId);
  if (!session || session.codeSubmitted) {
    return null;
  }
  session.codeSubmitted = true;

  const { child, bin, exited } = session;
  child.stdin?.write(`${code}\n`);
  child.stdin?.end();

  let timer: NodeJS.Timeout | undefined;
  await Promise.race([
    exited,
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, LOGIN_CODE_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
  endLogin(loginId);

  return readClaudeCodeStatus(bin);
}

/** Kills a running login. Unknown ids are ignored. */
export function cancelClaudeCodeLoginProcess(loginId: string): void {
  endLogin(loginId);
}

/** Validation for a pasted login code: no whitespace, bounded length. */
export const LoginCodeSchema = z
  .string()
  .min(1)
  .max(MAX_CODE_CHARS)
  .regex(/^\S+$/, "The code must not contain spaces.");
