"use server";

import { randomUUID } from "crypto";
import { generateText } from "ai";
import { z } from "zod";

import {
  AiProviderSchema,
  deleteAiProfile as deleteAiProfileFromDisk,
  deriveAiProfileName,
  getActiveAiProfile,
  getAiProfileById,
  getAiProfiles,
  maskApiKey,
  saveAiProfile as saveAiProfileToDisk,
  setActiveAiProfile as setActiveAiProfileOnDisk,
} from "@/config/ai";
import { ExecutablePathSchema } from "@/config/ai";
import type { AiProfile, AiProvider } from "@/config/ai";
import { resolveModel } from "@/lib/ai/provider";
import { FALLBACK_MODELS, listModels } from "@/lib/ai/model-catalog";
import {
  LoginCodeSchema,
  cancelClaudeCodeLoginProcess,
  readClaudeCodeStatus,
  startClaudeCodeLoginProcess,
  submitClaudeCodeLoginCodeToProcess,
  type ClaudeCodeLoginStart,
  type ClaudeCodeStatus,
} from "@/lib/ai/claude-code/cli";
import { classifyClaudeCodeError } from "@/lib/ai/provider-errors";

// ---------------------------------------------------------------------------
// Return types
// ---------------------------------------------------------------------------

export type ActionResult = { success: boolean; error?: string };

export interface AiProfileStatus {
  id: string;
  name: string;
  provider: AiProvider;
  model: string;
  baseUrl?: string;
  /** `claude-code` only: custom path to the `claude` binary, if set. */
  executablePath?: string;
  keyPreview?: string;
  isActive: boolean;
}

export interface AiProfilesStatus {
  profiles: AiProfileStatus[];
  activeProfileId: string | null;
}

export interface SaveAiProfileInput {
  /** Omit to create a new profile; provide an existing id to update it. */
  id?: string;
  /** Omit to keep the existing name (update) or auto-derive one (create). */
  name?: string;
  provider: AiProvider;
  model: string;
  /** Omit on update to keep the previously saved key unchanged. */
  apiKey?: string;
  /**
   * Merge-safe, same idea as `apiKey`, but with an explicit clear semantic
   * since `baseUrl` isn't a secret and the form always shows its current
   * value when the field is visible for a provider:
   * - Omit (`undefined`) to keep the previously saved base URL unchanged
   *   (e.g. the provider's base-URL field isn't rendered at all, as for
   *   Anthropic/Google).
   * - Pass `""` to explicitly clear a previously saved base URL.
   * - Pass a non-empty absolute URL to set/replace it.
   */
  baseUrl?: string;
  /**
   * `claude-code` only. Same merge semantics as `baseUrl`: omit to keep the
   * saved path, `""` to clear it, or a non-empty path to set it.
   */
  executablePath?: string;
}

export type SaveAiProfileResult =
  | { success: true; profile: AiProfileStatus; activeProfileId: string }
  | { success: false; error: string };

export type DeleteAiProfileResult =
  | { success: true; activeProfileId: string }
  | { success: false; error: string };

export type ListAvailableModelsInput =
  | { profileId: string }
  | {
      draft: {
        provider: AiProvider;
        apiKey?: string;
        baseUrl?: string;
        executablePath?: string;
      };
    };

export type ListAvailableModelsResult =
  | { success: true; models: string[] }
  | { success: false; error: string; fallback: string[] };

export type TestAiConnectionResult =
  | { success: true; latencyMs: number }
  | { success: false; error: string };

/** Max time to wait for a provider response before treating it as failed. */
const TEST_CONNECTION_TIMEOUT_MS = 15_000;

const CLAUDE_CODE_ERROR_MESSAGES = {
  claude_code_not_installed:
    "Claude Code is not installed. Install it, then try again.",
  claude_code_not_logged_in:
    "Claude Code is not logged in. Sign in with your Claude account first.",
  claude_code_rate_limit:
    "Claude Code hit a rate or usage limit. Try again later.",
} as const;

/** Spawning the local Claude Code CLI is much slower than an HTTP call. */
const CLAUDE_CODE_TEST_TIMEOUT_MS = 45_000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toProfileStatus(
  profile: AiProfile,
  activeProfileId: string | null
): AiProfileStatus {
  return {
    id: profile.id,
    name: profile.name,
    provider: profile.provider,
    model: profile.model,
    baseUrl: profile.baseUrl,
    executablePath: profile.executablePath,
    keyPreview: profile.apiKey ? maskApiKey(profile.apiKey) : undefined,
    isActive: profile.id === activeProfileId,
  };
}

// ---------------------------------------------------------------------------
// Profile actions (v1.1)
// ---------------------------------------------------------------------------

/**
 * Returns masked status for every saved AI profile plus which one is
 * active. Safe to expose to the client — never returns raw API keys.
 */
export async function getAiProfilesStatus(): Promise<AiProfilesStatus> {
  const profiles = getAiProfiles();
  const activeProfileId = getActiveAiProfile()?.id ?? null;

  return {
    profiles: profiles.map((p) => toProfileStatus(p, activeProfileId)),
    activeProfileId,
  };
}

const SaveAiProfileInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).optional(),
  provider: AiProviderSchema,
  model: z.string().trim().min(1, "Model is required"),
  apiKey: z.string().trim().min(1).optional(),
  // Trimmed first so whitespace-only input is treated as "" (explicit
  // clear) rather than failing URL validation. See `SaveAiProfileInput`'s
  // `baseUrl` doc for the full omit/clear/set semantics.
  baseUrl: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z.union([z.literal(""), z.string().url()]).optional()
  ),
  // Same omit/clear/set semantics as `baseUrl` (`""` clears).
  executablePath: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z.union([z.literal(""), ExecutablePathSchema]).optional()
  ),
});

/**
 * Creates a new profile (no `id`, or an `id` not matching a saved profile)
 * or updates an existing one. Merge-safe: omitting `apiKey` on an update
 * keeps the previously saved key (the client never receives the real key
 * back from `getAiProfilesStatus`, so it can't round-trip it — this lets
 * the settings form save changes to the model/name/base URL without
 * forcing the user to re-paste their key every time). `baseUrl` is
 * merge-safe the same way, but — since it isn't a secret — also supports an
 * explicit clear: omit it to keep the stored value, pass `""` to clear it,
 * or a non-empty URL to replace it (see `SaveAiProfileInput`).
 */
export async function saveAiProfile(
  input: SaveAiProfileInput
): Promise<SaveAiProfileResult> {
  const parsed = SaveAiProfileInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(", "),
    };
  }

  const data = parsed.data;
  const existing = data.id ? getAiProfileById(data.id) : null;

  const baseUrl =
    data.baseUrl === undefined
      ? existing?.baseUrl
      : data.baseUrl === ""
        ? undefined
        : data.baseUrl;

  const executablePath =
    data.executablePath === undefined
      ? existing?.executablePath
      : data.executablePath === ""
        ? undefined
        : data.executablePath;

  const isClaudeCodeProfile = data.provider === "claude-code";

  const profile: AiProfile = {
    id: data.id ?? randomUUID(),
    name:
      data.name ??
      existing?.name ??
      deriveAiProfileName(data.provider, data.model),
    provider: data.provider,
    model: data.model,
    // Claude Code signs in with the user's own Claude account and never reads
    // a key or base URL, so converting an API-key profile drops the old ones
    // instead of leaving a stale secret on disk.
    apiKey: isClaudeCodeProfile ? undefined : (data.apiKey ?? existing?.apiKey),
    baseUrl: isClaudeCodeProfile ? undefined : baseUrl,
    executablePath,
  };

  const result = saveAiProfileToDisk(profile);
  if (!result.success || !result.activeProfileId) {
    return { success: false, error: result.error ?? "Failed to save profile." };
  }

  return {
    success: true,
    profile: toProfileStatus(profile, result.activeProfileId),
    activeProfileId: result.activeProfileId,
  };
}

/**
 * Deletes a profile by id.
 *
 * Semantics: refuses to delete the last remaining profile (there must
 * always be at least one). Deleting the currently active profile
 * automatically reassigns the active profile to the first one remaining —
 * the caller should refresh via `getAiProfilesStatus` afterward to reflect
 * the new active profile in the UI.
 */
export async function deleteAiProfile(
  id: string
): Promise<DeleteAiProfileResult> {
  const parsed = z.string().trim().min(1).safeParse(id);
  if (!parsed.success) {
    return { success: false, error: "Invalid profile id." };
  }

  const result = deleteAiProfileFromDisk(parsed.data);
  if (!result.success || !result.activeProfileId) {
    return {
      success: false,
      error: result.error ?? "Failed to delete profile.",
    };
  }

  return { success: true, activeProfileId: result.activeProfileId };
}

/** Switches the active profile. Fails if `id` doesn't match a saved profile. */
export async function setActiveAiProfile(id: string): Promise<ActionResult> {
  const parsed = z.string().trim().min(1).safeParse(id);
  if (!parsed.success) {
    return { success: false, error: "Invalid profile id." };
  }

  return setActiveAiProfileOnDisk(parsed.data);
}

const DraftProfileSchema = z.object({
  provider: AiProviderSchema,
  apiKey: z.string().trim().min(1).optional(),
  baseUrl: z.string().trim().url().optional(),
  executablePath: ExecutablePathSchema.optional(),
});

/**
 * Lists chat-capable models for either a saved profile (`{ profileId }`) or
 * an unsaved draft (`{ draft: {...} }`) — the latter lets the settings form
 * populate the model dropdown before the profile is ever saved. Falls back
 * to a static per-provider suggestion list on any failure. Never echoes the
 * API key back to the client.
 */
export async function listAvailableModels(
  input: ListAvailableModelsInput
): Promise<ListAvailableModelsResult> {
  let provider: AiProvider;
  let profileInput: {
    provider: AiProvider;
    apiKey?: string;
    baseUrl?: string;
    executablePath?: string;
  };

  if ("profileId" in input) {
    const profile = getAiProfileById(input.profileId);
    if (!profile) {
      return { success: false, error: "Profile not found.", fallback: [] };
    }
    provider = profile.provider;
    profileInput = profile;
  } else {
    const parsed = DraftProfileSchema.safeParse(input.draft);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
        fallback: [],
      };
    }
    provider = parsed.data.provider;
    profileInput = parsed.data;
  }

  const result = await listModels(profileInput);
  if ("models" in result) {
    return { success: true, models: result.models };
  }

  return {
    success: false,
    error: result.error,
    fallback: [...FALLBACK_MODELS[provider]],
  };
}

/**
 * Tests connectivity to the given profile (or the active one, if omitted)
 * by resolving its model and issuing a minimal `generateText` call. Returns
 * a sanitized, user-facing error message on failure — never the raw error
 * or API key.
 */
export async function testAiConnection(
  profileId?: string
): Promise<TestAiConnectionResult> {
  const profile = profileId
    ? getAiProfileById(profileId)
    : getActiveAiProfile();

  if (!profile) {
    return {
      success: false,
      error: profileId
        ? "Profile not found."
        : "No AI provider configured yet. Save a profile first.",
    };
  }

  const startedAt = Date.now();

  try {
    const model = resolveModel(profile);
    await generateText({
      model,
      prompt: "Reply with OK",
      abortSignal: AbortSignal.timeout(
        profile.provider === "claude-code"
          ? CLAUDE_CODE_TEST_TIMEOUT_MS
          : TEST_CONNECTION_TIMEOUT_MS
      ),
    });

    return { success: true, latencyMs: Date.now() - startedAt };
  } catch (error) {
    return { success: false, error: describeAiError(error, profile.provider) };
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Maps a raw provider/network error into a sanitized, actionable message.
 * Never includes the raw error object (which may embed request headers or
 * other sensitive details) in the returned string.
 */
function describeAiError(error: unknown, provider: AiProvider): string {
  if (provider === "claude-code") {
    const classified = classifyClaudeCodeError(error);
    if (classified) {
      return CLAUDE_CODE_ERROR_MESSAGES[classified.code];
    }
    return "Claude Code did not respond. Check that it is installed and you are logged in.";
  }

  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  // Ollama-specific: server not running / model not pulled
  if (provider === "ollama") {
    if (
      lower.includes("econnrefused") ||
      lower.includes("fetch failed") ||
      lower.includes("failed to fetch")
    ) {
      return "Could not reach Ollama. Make sure it's running (`ollama serve`) and the model is pulled (`ollama pull <model>`).";
    }
    if (lower.includes("not found") || lower.includes("404")) {
      return "Model not found on your Ollama server. Pull it first with `ollama pull <model>`.";
    }
  }

  // Auth errors (401/403 or key-related wording)
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthorized") ||
    lower.includes("invalid api key") ||
    lower.includes("incorrect api key") ||
    lower.includes("authentication")
  ) {
    return "Authentication failed. Check that your API key is correct and active.";
  }

  // Network errors
  if (
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("fetch failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("timeout") ||
    lower.includes("network")
  ) {
    return "Could not reach the AI provider. Check your internet connection and base URL.";
  }

  // Rate limiting
  if (lower.includes("429") || lower.includes("rate limit")) {
    return "Rate limited by the provider. Please wait a moment and try again.";
  }

  return "Connection test failed. Check your provider, model, and API key.";
}

// ---------------------------------------------------------------------------
// Claude Code (local CLI) actions
//
// These never read, log or return credentials: the CLI keeps its own login,
// and the one-time login code is passed straight to the CLI process.
// ---------------------------------------------------------------------------

export type ClaudeCodeActionResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      error: string;
      /**
       * The input was rejected before anything reached the CLI, so the same
       * login can still be completed with corrected input.
       */
      retryable?: boolean;
    };

const LoginIdSchema = z.string().uuid();

/**
 * Reports whether the Claude Code CLI is installed and logged in.
 * `executablePath` overrides the `claude` found on PATH.
 */
export async function getClaudeCodeStatus(
  executablePath?: string
): Promise<ClaudeCodeActionResult<ClaudeCodeStatus>> {
  const path = ExecutablePathSchema.optional().safeParse(executablePath);
  if (!path.success) {
    return {
      success: false,
      error:
        path.error.issues[0]?.message ?? "Invalid path to the Claude Code CLI.",
    };
  }
  try {
    return { success: true, data: await readClaudeCodeStatus(path.data) };
  } catch {
    return { success: false, error: "Could not check Claude Code." };
  }
}

/**
 * Starts the Claude subscription login. Open `data.url` in a browser, sign
 * in, then pass the code shown there to `submitClaudeCodeLoginCode`.
 */
export async function startClaudeCodeLogin(
  executablePath?: string
): Promise<ClaudeCodeActionResult<ClaudeCodeLoginStart>> {
  const path = ExecutablePathSchema.optional().safeParse(executablePath);
  if (!path.success) {
    return {
      success: false,
      error:
        path.error.issues[0]?.message ?? "Invalid path to the Claude Code CLI.",
    };
  }
  try {
    const started = await startClaudeCodeLoginProcess(path.data);
    if (!started) {
      return {
        success: false,
        error:
          "Could not start the Claude Code sign-in. Check that Claude Code is installed, or run claude auth login in a terminal.",
      };
    }
    return { success: true, data: started };
  } catch {
    return { success: false, error: "Could not start the Claude Code login." };
  }
}

/** Completes a login started with `startClaudeCodeLogin`; one try per login. */
export async function submitClaudeCodeLoginCode(
  loginId: string,
  code: string
): Promise<ClaudeCodeActionResult<ClaudeCodeStatus>> {
  const id = LoginIdSchema.safeParse(loginId);
  const parsedCode = LoginCodeSchema.safeParse(code);
  if (!id.success) {
    return {
      success: false,
      error: "This login has expired. Start the login again.",
    };
  }
  if (!parsedCode.success) {
    return {
      success: false,
      error: "That code does not look right. Copy it again without spaces.",
      retryable: true,
    };
  }
  try {
    const status = await submitClaudeCodeLoginCodeToProcess(
      id.data,
      parsedCode.data
    );
    if (!status) {
      return {
        success: false,
        error: "This login has expired. Start the login again.",
      };
    }
    return { success: true, data: status };
  } catch {
    return { success: false, error: "Could not complete the login." };
  }
}

/** Cancels a pending login. Always succeeds. */
export async function cancelClaudeCodeLogin(
  loginId: string
): Promise<{ success: boolean }> {
  const id = LoginIdSchema.safeParse(loginId);
  if (id.success) {
    cancelClaudeCodeLoginProcess(id.data);
  }
  return { success: true };
}
