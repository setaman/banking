import { existsSync, readFileSync, renameSync, writeFileSync } from "fs";
import { join } from "path";
import { z } from "zod";

export const CONFIG_PATH = join(process.cwd(), "banking.config.json");

export const BankCredentialSchema = z.object({
  cookie: z.string().trim().min(1, "Cookie cannot be empty"),
  xsrfToken: z.string().trim().min(1).optional(),
  /** ISO timestamp of when the cookie was saved (absent on older configs). */
  savedAt: z.string().optional(),
});

// The `ai` key is intentionally left unvalidated/untyped here (rather than
// importing `AiConfigSchema` from `@/config/ai`): its on-disk shape has
// changed across versions (pre-v1.1 single-profile vs v1.1+ multi-profile),
// and `@/config/ai`'s own `readAiConfig` is solely responsible for
// validating/migrating it. Tying `ConfigSchema` to a specific `ai` shape
// would make `loadCredentials()` (used only for `dkb`/`deutscheBank`) fail
// to parse the *entire* file — and silently break bank credential reads —
// whenever the `ai` key is in a shape this schema doesn't expect.
export const ConfigSchema = z.object({
  dkb: BankCredentialSchema.optional(),
  deutscheBank: BankCredentialSchema.optional(),
  ai: z.unknown().optional(),
});

export type BankingConfig = z.infer<typeof ConfigSchema>;

/**
 * Reads and validates banking.config.json from disk. Returns null if the file
 * is missing or fails schema validation. Never exposes raw credentials to callers.
 */
export function loadCredentials(): BankingConfig | null {
  if (!existsSync(CONFIG_PATH)) {
    return null;
  }

  const raw = readFileSync(CONFIG_PATH, "utf-8");
  const parsed = JSON.parse(raw);
  const result = ConfigSchema.safeParse(parsed);

  if (!result.success) {
    console.error("Invalid banking.config.json:", result.error.format());
    return null;
  }

  return result.data;
}

/**
 * Returns true if a cookie credential is stored for the given institution.
 */
export function hasCredentials(institution: keyof BankingConfig): boolean {
  const config = loadCredentials();
  return config !== null && config[institution] !== undefined;
}

export interface InstitutionCredentialStatus {
  readonly configured: boolean;
  /** ISO timestamp of when the cookie was saved, or null when unknown. */
  readonly savedAt: string | null;
  /** The LAST 4 characters of the cookie only, or null. Never more. */
  readonly last4: string | null;
}

/**
 * Returns the credential status for each supported institution: whether a
 * cookie is saved, when it was saved, and the last 4 characters of it.
 * Nothing else about the cookie leaves the server (never the first
 * characters, never the full value). A cookie too short for a 4-character
 * tail to be harmless reports no tail at all.
 */
export function getCredentialStatus(): {
  dkb: InstitutionCredentialStatus;
  deutscheBank: InstitutionCredentialStatus;
} {
  const config = loadCredentials();

  const describe = (
    credential: { cookie: string; savedAt?: string } | undefined
  ): InstitutionCredentialStatus => {
    if (!credential?.cookie) {
      return { configured: false, savedAt: null, last4: null };
    }
    const { cookie, savedAt } = credential;
    return {
      configured: true,
      savedAt: savedAt ?? null,
      last4: cookie.length >= 16 ? cookie.slice(-4) : null,
    };
  };

  return {
    dkb: describe(config?.dkb),
    deutscheBank: describe(config?.deutscheBank),
  };
}

/**
 * Saves or updates credentials for a single institution in banking.config.json.
 * Writes atomically via a temp file rename. Sibling institutions are preserved.
 * Never logs secret values.
 */
export function saveCredentials(
  institution: keyof BankingConfig,
  credential: { cookie: string }
): { success: boolean; error?: string } {
  const validation = BankCredentialSchema.safeParse({
    cookie: credential.cookie,
  });

  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues.map((i) => i.message).join(", "),
    };
  }

  try {
    // Read existing config or start with empty object
    let existing: BankingConfig = {};
    if (existsSync(CONFIG_PATH)) {
      const raw = readFileSync(CONFIG_PATH, "utf-8");
      const parsed = ConfigSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        existing = parsed.data;
      }
    }

    // Merge: overwrite only the given institution, preserve siblings
    const updated: BankingConfig = {
      ...existing,
      [institution]: {
        cookie: validation.data.cookie,
        savedAt: new Date().toISOString(),
      },
    };

    const tmpPath = CONFIG_PATH + ".tmp";
    writeFileSync(tmpPath, JSON.stringify(updated, null, 2), "utf-8");
    renameSync(tmpPath, CONFIG_PATH);

    return { success: true };
  } catch {
    // Do not leak filesystem paths or secret values in the error message
    return {
      success: false,
      error: "Failed to save credentials. Check file system permissions.",
    };
  }
}
