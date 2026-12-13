import { accessSync, constants, statSync } from "fs";
import { delimiter, isAbsolute, join } from "path";

/**
 * One rule for which `claude` program every Claude Code feature uses (status
 * check, sign-in and chat), so the settings card can never describe a
 * different program than the one that answers questions:
 *
 *   1. The "Path to claude" the user set on the profile: an absolute path,
 *      or a bare command name looked up on PATH (relative paths are refused).
 *   2. Otherwise the first `claude` found on the server's PATH.
 *
 * The Agent SDK's own bundled binary is deliberately NOT used: without an
 * explicit path it would pick that binary while a terminal login (and the
 * status card) refer to the `claude` on PATH. If nothing is found the bare
 * name is returned, which fails with "not found" everywhere in the same way.
 *
 * Server-only.
 */

const DEFAULT_BINARY = "claude";
const MAX_PATH_CHARS = 1_024;

function isExecutableFile(file: string): boolean {
  try {
    if (!statSync(file).isFile()) {
      return false;
    }
    accessSync(file, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function findOnPath(name: string): string | undefined {
  const dirs = (process.env.PATH ?? "").split(delimiter).filter(Boolean);
  const extensions =
    process.platform === "win32"
      ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";")
      : [""];
  for (const dir of dirs) {
    if (!isAbsolute(dir)) {
      continue;
    }
    for (const ext of extensions) {
      const candidate = join(dir, `${name}${ext}`);
      if (isExecutableFile(candidate)) {
        return candidate;
      }
    }
  }
  return undefined;
}

/**
 * Returns the program to run, or `null` if the configured path is unusable
 * (too long or containing a NUL byte).
 */
export function resolveClaudeExecutable(
  executablePath?: string
): string | null {
  const trimmed = executablePath?.trim();
  if (trimmed) {
    if (trimmed.length > MAX_PATH_CHARS || trimmed.includes("\0")) {
      return null;
    }
    // Relative paths (./bin/claude) are rejected at save time; refuse them
    // here too so every caller resolves the same program.
    if (/[\\/]/.test(trimmed) && !isAbsolute(trimmed)) {
      return null;
    }
    return isAbsolute(trimmed) ? trimmed : (findOnPath(trimmed) ?? trimmed);
  }
  return findOnPath(DEFAULT_BINARY) ?? DEFAULT_BINARY;
}
