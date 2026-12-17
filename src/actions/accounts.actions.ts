"use server";

import { revalidatePath } from "next/cache";

import { getDb, getDbMode, toPlain, updateDb } from "@/lib/db";
import { isAccountCurrent } from "@/lib/banking/account-utils";
import type { UnifiedAccount, UnifiedBalance } from "@/lib/banking/types";

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Builds a Map of institutionId → ISO timestamp of the most recent *successful*
 * sync for that institution. Used by `isAccountCurrent` to detect stale accounts.
 */
async function buildLatestSyncMap(): Promise<Map<string, string>> {
  const db = await getDb();
  const map = new Map<string, string>();

  for (const entry of db.data.syncHistory) {
    if (entry.status !== "success") continue;
    const existing = map.get(entry.institutionId);
    if (existing === undefined || entry.lastSyncAt > existing) {
      map.set(entry.institutionId, entry.lastSyncAt);
    }
  }

  return map;
}

// ---------------------------------------------------------------------------
// Read actions
// ---------------------------------------------------------------------------

export async function getAccounts(): Promise<UnifiedAccount[]> {
  const db = await getDb();
  return toPlain(db.data.accounts);
}

export async function getAccountById(
  id: string
): Promise<UnifiedAccount | undefined> {
  const db = await getDb();
  return toPlain(db.data.accounts.find((a) => a.id === id));
}

/**
 * Returns the IDs of all accounts that are considered current/active according
 * to `isAccountCurrent` (not manually closed and not stale after a sync).
 */
export async function getActiveAccountIds(): Promise<Set<string>> {
  const db = await getDb();
  const latestSyncMap = await buildLatestSyncMap();
  const activeIds = new Set<string>();

  for (const account of db.data.accounts) {
    if (isAccountCurrent(account, latestSyncMap)) {
      activeIds.add(account.id);
    }
  }

  return activeIds;
}

export async function getLatestBalances(options?: {
  activeOnly?: boolean;
}): Promise<Map<string, UnifiedBalance>> {
  const db = await getDb();
  const latest = new Map<string, UnifiedBalance>();

  for (const balance of db.data.balances) {
    const existing = latest.get(balance.accountId);
    if (!existing || balance.fetchedAt > existing.fetchedAt) {
      latest.set(balance.accountId, { ...balance });
    }
  }

  if (options?.activeOnly) {
    const activeIds = await getActiveAccountIds();
    for (const accountId of latest.keys()) {
      if (!activeIds.has(accountId)) {
        latest.delete(accountId);
      }
    }
  }

  return latest;
}

export async function getTotalBalance(): Promise<number> {
  const balances = await getLatestBalances({ activeOnly: true });
  let total = 0;
  for (const balance of balances.values()) {
    total += balance.amount;
  }
  return total;
}

export interface AccountWithBalance {
  id: string;
  name: string;
  type: string;
  balance: number;
}

/**
 * Accounts with their latest balance, for the dashboard. By default only
 * accounts that count towards the total balance (`activeOnly`) are returned,
 * so the list always sums to `getTotalBalance()`.
 */
export async function getAccountsWithBalances(options?: {
  activeOnly?: boolean;
}): Promise<AccountWithBalance[]> {
  const activeOnly = options?.activeOnly ?? true;
  const db = await getDb();
  const balances = await getLatestBalances({ activeOnly });
  return db.data.accounts
    .filter((a) => !activeOnly || balances.has(a.id))
    .map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: balances.get(a.id)?.amount ?? 0,
    }));
}

export async function getBalanceHistory(
  accountId?: string
): Promise<UnifiedBalance[]> {
  const db = await getDb();
  const balances = accountId
    ? db.data.balances.filter((b) => b.accountId === accountId)
    : [...db.data.balances];

  return toPlain(balances).sort((a, b) =>
    a.fetchedAt.localeCompare(b.fetchedAt)
  );
}

// ---------------------------------------------------------------------------
// Mutation actions
// ---------------------------------------------------------------------------

const DEMO_READ_ONLY_ERROR =
  "Demo data is read-only. Turn off demo data to manage real accounts.";

/**
 * Manually marks an account as closed. Closed accounts are excluded from the
 * Total Balance and any active-only balance calculations.
 */
export async function closeAccount(
  accountId: string
): Promise<{ success: boolean; error?: string }> {
  if ((await getDbMode()) === "demo") {
    return { success: false, error: DEMO_READ_ONLY_ERROR };
  }

  const db = await getDb();
  const account = db.data.accounts.find((a) => a.id === accountId);

  if (!account) {
    return { success: false, error: `Account not found: ${accountId}` };
  }

  if (account.status === "closed") {
    return { success: false, error: "Account is already closed." };
  }

  const saved = await updateDb((draft) => {
    const target = draft.accounts.find((a) => a.id === accountId);
    if (!target) throw new Error(`Account not found: ${accountId}`);
    target.status = "closed";
    draft.meta.lastModifiedAt = new Date().toISOString();
  });
  if (!saved.success) return saved;

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/insights");

  return { success: true };
}

/**
 * Reactivates a previously closed account so it is included in balance totals
 * again. A stale account that was closed manually can be reactivated this way;
 * the staleness check will then determine whether it counts.
 */
export async function reactivateAccount(
  accountId: string
): Promise<{ success: boolean; error?: string }> {
  if ((await getDbMode()) === "demo") {
    return { success: false, error: DEMO_READ_ONLY_ERROR };
  }

  const db = await getDb();
  const account = db.data.accounts.find((a) => a.id === accountId);

  if (!account) {
    return { success: false, error: `Account not found: ${accountId}` };
  }

  if (account.status !== "closed") {
    return { success: false, error: "Account is not closed." };
  }

  const saved = await updateDb((draft) => {
    const target = draft.accounts.find((a) => a.id === accountId);
    if (!target) throw new Error(`Account not found: ${accountId}`);
    target.status = "active";
    draft.meta.lastModifiedAt = new Date().toISOString();
  });
  if (!saved.success) return saved;

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/insights");

  return { success: true };
}
