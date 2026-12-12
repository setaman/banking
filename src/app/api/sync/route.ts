import { NextResponse } from "next/server";

import { getAdapter, registerAdapter } from "@/lib/banking/adapters";
import { dkbAdapter } from "@/lib/banking/adapters/dkb";
import { syncBank } from "@/lib/banking/sync";
import {
  COOKIE_REQUIRED_ERROR,
  SyncRequestSchema,
  type BankCredentials,
} from "@/lib/banking/types";

// Register adapters on module load
registerAdapter(dkbAdapter);

/**
 * POST /api/sync with JSON `{ cookie: string, institutionId?: string }`.
 * The cookie is used in memory for this one sync and never stored or logged.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: COOKIE_REQUIRED_ERROR }, { status: 400 });
  }

  const parsed = SyncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: COOKIE_REQUIRED_ERROR }, { status: 400 });
  }

  const { institutionId, cookie } = parsed.data;

  try {
    const adapter = getAdapter(institutionId);
    if (!adapter) {
      return NextResponse.json(
        { error: `No adapter registered for institution: ${institutionId}` },
        { status: 400 }
      );
    }

    const credentials: BankCredentials = { cookie };
    const metadata = await syncBank(adapter, credentials);

    return NextResponse.json(metadata, { status: 200 });
  } catch (error) {
    // Log the message only; the request body (cookie) is never logged.
    console.error(
      "Sync error:",
      error instanceof Error ? error.message : "unknown"
    );

    return NextResponse.json(
      {
        error: "Sync failed",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
