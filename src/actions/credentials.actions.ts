"use server";

import { z } from "zod";

import {
  fetchDkbAccounts,
  DkbAuthError,
  DkbNetworkError,
} from "@/lib/banking/adapters/dkb/api";
import type { BankCredentials } from "@/lib/banking/types";
import { getDbMode } from "@/lib/db";

// --- Input schemas ---

const TestConnectionInputSchema = z.object({
  cookie: z.string().trim().min(10, "Session cookie looks too short"),
});

// --- Action return types ---

export type TestConnectionResult =
  | { success: true; accountCount: number }
  | { success: false; error: string };

// --- Actions ---

/**
 * Tests a pasted DKB session cookie by making a real accounts API call.
 * Returns the number of accounts found on success.
 * Blocks execution in demo mode.
 */
export async function testConnectionAction(input: {
  cookie: string;
}): Promise<TestConnectionResult> {
  // Block in demo mode — no real network calls allowed
  if ((await getDbMode()) === "demo") {
    return {
      success: false,
      error: "Disable demo mode to test a real connection.",
    };
  }

  const parsed = TestConnectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(", "),
    };
  }

  const credentials: BankCredentials = {
    cookie: parsed.data.cookie,
  };

  try {
    const accounts = await fetchDkbAccounts(credentials);
    return { success: true, accountCount: accounts.length };
  } catch (error) {
    if (error instanceof DkbAuthError) {
      return {
        success: false,
        error:
          "Session is invalid or expired. Please paste a fresh cookie from DKB.",
      };
    }
    if (error instanceof DkbNetworkError) {
      return {
        success: false,
        error: "Could not reach DKB. Check your internet connection.",
      };
    }
    return {
      success: false,
      error: "Unexpected error while testing the connection.",
    };
  }
}
