"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { getDb, getDbMode, DEMO_COOKIE } from "@/lib/db";

/** One year, per browser. httpOnly: only the server reads the mode. */
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
} as const;

function revalidateAll(): void {
  revalidatePath("/", "layout");
}

/** Outcome of a mode switch. `error` is set whenever `success` is false. */
export interface DemoModeResult {
  success: boolean;
  transactionCount?: number;
  error?: string;
}

/**
 * Switches this browser to demo data. The demo database is built in memory
 * (no file write), so this works on read-only hosts. The cookie is only set
 * once the data is confirmed to be there; failures come back as `error`.
 */
export async function enableDemoMode(): Promise<DemoModeResult> {
  try {
    const db = await getDb("demo");
    const transactionCount = db.data.transactions.length;

    if (db.data.accounts.length === 0 || transactionCount === 0) {
      return { success: false, error: "Demo data could not be prepared." };
    }

    (await cookies()).set(DEMO_COOKIE, "demo", COOKIE_OPTIONS);
    revalidateAll();

    return { success: true, transactionCount };
  } catch (error) {
    console.error("[Demo] Failed to enable demo mode:", error);
    return { success: false, error: "Demo mode could not be turned on." };
  }
}

/** Switches this browser back to real data (db.json). */
export async function disableDemoMode(): Promise<DemoModeResult> {
  try {
    (await cookies()).set(DEMO_COOKIE, "real", COOKIE_OPTIONS);
    revalidateAll();
    return { success: true };
  } catch (error) {
    console.error("[Demo] Failed to disable demo mode:", error);
    return { success: false, error: "Demo mode could not be turned off." };
  }
}

export async function isDemoMode(): Promise<boolean> {
  return (await getDbMode()) === "demo";
}
