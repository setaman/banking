"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { getDb, getDbMode, DEMO_COOKIE } from "@/lib/db";
import { generateDemoData } from "@/lib/db/seed";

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

/** Switches this browser to demo data (db-demo.json), seeding it when empty. */
export async function enableDemoMode(): Promise<{
  success: boolean;
  transactionCount: number;
}> {
  const db = await getDb("demo");

  if (db.data.transactions.length === 0) {
    db.data = generateDemoData();
    await db.write();
  }

  (await cookies()).set(DEMO_COOKIE, "demo", COOKIE_OPTIONS);
  revalidateAll();

  return { success: true, transactionCount: db.data.transactions.length };
}

/** Switches this browser back to real data (db.json). */
export async function disableDemoMode(): Promise<{ success: boolean }> {
  (await cookies()).set(DEMO_COOKIE, "real", COOKIE_OPTIONS);
  revalidateAll();
  return { success: true };
}

export async function isDemoMode(): Promise<boolean> {
  return (await getDbMode()) === "demo";
}
