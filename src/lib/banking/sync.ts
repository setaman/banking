import { getDb, toPlain, updateDb } from "@/lib/db";
import type {
  BankAdapter,
  BankCredentials,
  SyncMetadata,
  UnifiedTransaction,
  UnifiedAccount,
  UnifiedBalance,
} from "@/lib/banking/types";
import { createTransactionId } from "@/lib/banking/utils";
import { reconcilePendingTransactions } from "@/lib/banking/pending-reconciliation";
import { createBackup } from "@/lib/db/backup";

/** Defensive: strip the session cookie from any message before it is stored or returned. */
function redactCookie(message: string, credentials: BankCredentials): string {
  const cookie = credentials.cookie;
  return cookie ? message.split(cookie).join("[redacted]") : message;
}

/**
 * Optional fields some adapters attach to the unified account at runtime.
 * They are not part of the stored schema, so they are read defensively.
 */
type AccountWithExtras = UnifiedAccount & {
  referenceAccount?: {
    iban?: string | number;
    accountNumber?: string | number;
  };
  accountNumber?: string | number;
  accountNr?: string | number;
};

/** Shape of the DKB raw payload fields used for internal-transfer detection. */
type RawTransferAttributes = {
  attributes?: {
    creditor?: { name?: unknown };
    debtor?: { name?: unknown };
  };
};

export async function syncBank(
  adapter: BankAdapter,
  credentials: BankCredentials
): Promise<SyncMetadata> {
  // Create backup of current DB state before sync
  const backupResult = await createBackup();
  if (!backupResult.success) {
    console.warn(
      "[Sync] Backup failed, proceeding with sync:",
      backupResult.error
    );
  }

  const db = await getDb();
  const startTime = new Date();

  // Config toggles
  const TAG_INTERNAL_TRANSFERS = true; // mark internal transfers with category/raw marker

  try {
    // Fetch accounts
    const accounts = await adapter.fetchAccounts(credentials);
    // Fetched data is collected here and written to the database in a single
    // atomic update once every account has been processed.
    const accountUpserts: UnifiedAccount[] = [];
    const newBalances: UnifiedBalance[] = [];
    // Per account, in order: the reconcile window and the transactions added.
    // Replayed against the live data inside the single update below.
    const transactionSteps: {
      accountId: string;
      since: Date | undefined;
      added: UnifiedTransaction[];
    }[] = [];
    // Working view of the stored transactions (dedup and reconciliation).
    let workingTransactions = [
      ...db.data.transactions,
    ] as unknown as UnifiedTransaction[];
    let totalNewTransactions = 0;
    let totalFetched = 0;
    let syncedAccounts = 0;
    const accountErrors: NonNullable<SyncMetadata["accountErrors"]> = [];

    // Build lookup maps for owned account identifiers (IBAN and accountNr)
    const ownAccountIdsByIban = new Map<string, string>();
    const ownAccountIdsByAccountNr = new Map<string, string>();
    // Build holder name lookup for name-based detection (normalized lowercase)
    const holderNameToAccountIds = new Map<string, string[]>();

    for (const unifiedAcc of accounts) {
      const acc: AccountWithExtras = unifiedAcc;
      // acc.iban may be present on attributes
      // acc likely matches UnifiedAccount shape produced by the adapter
      if (acc.iban) {
        const iban = String(acc.iban).replace(/\s+/g, "").toUpperCase();
        ownAccountIdsByIban.set(iban, acc.id);
      }

      // If the adapter included a referenceAccount under attributes, use it too
      const ref = acc.referenceAccount;
      if (ref?.iban) {
        const rIban = String(ref.iban).replace(/\s+/g, "").toUpperCase();
        ownAccountIdsByIban.set(rIban, acc.id);
      }
      if (ref?.accountNumber) {
        const acctNr = String(ref.accountNumber);
        ownAccountIdsByAccountNr.set(acctNr, acc.id);
      }

      // Some adapters may expose account number directly on the unified account under `externalId` or similar; attempt to capture common keys
      const possibleAccountNr = acc.accountNumber || acc.accountNr;
      if (possibleAccountNr) {
        ownAccountIdsByAccountNr.set(String(possibleAccountNr), acc.id);
      }

      // Holder name mapping (normalize: trim + collapse spaces + lowercase)
      const holderName = acc.holderName || acc.name || undefined;
      if (holderName) {
        const n = String(holderName).replace(/\s+/g, " ").trim().toLowerCase();
        const existing = holderNameToAccountIds.get(n) || [];
        existing.push(acc.id);
        holderNameToAccountIds.set(n, existing);
      }
    }

    for (const account of accounts) {
      try {
        const syncTimestamp = startTime.toISOString();
        accountUpserts.push({
          ...account,
          lastSyncedAt: syncTimestamp,
          lastSeenAt: syncTimestamp,
        });

        // Fetch and store balance
        const balance = await adapter.fetchBalances(account.id, credentials);
        newBalances.push(balance);

        // Fetch transactions (since last sync or all)
        const lastSync = db.data.syncHistory
          .filter(
            (s) =>
              s.institutionId === adapter.institutionId &&
              s.status === "success"
          )
          .sort((a, b) => b.lastSyncAt.localeCompare(a.lastSyncAt))[0];

        const since = lastSync ? new Date(lastSync.lastSyncAt) : undefined;
        const transactions = await adapter.fetchTransactions(
          account.id,
          credentials,
          since
        );

        totalFetched += transactions.length;

        // Fetch succeeded for this account: reconcile previously-stored pending
        // transactions before dedup/insert. This prevents permanent duplicates
        // when a pending transaction later books under a rewritten
        // description/date (see docs/PROJECT-STATE.md for details). Only runs
        // after a successful fetch so a failed fetch never deletes data.
        const { kept, removedCount } = reconcilePendingTransactions(
          workingTransactions,
          { accountId: account.id, since }
        );
        if (removedCount > 0) {
          workingTransactions = kept;
          console.log(
            `[Sync] Removed ${removedCount} superseded/stale pending transactions for account ${account.id}`
          );
        }

        // Map and tag internal transfers before dedup
        const mappedTransactions = transactions.map((t) => t);

        // Helper: detect and tag internal transfers using raw attributes from DKB
        function detectAndTagInternalTransfer(
          tx: UnifiedTransaction,
          currentAccount: UnifiedAccount
        ): boolean {
          try {
            if (!TAG_INTERNAL_TRANSFERS) return false;

            const raw = tx.raw as RawTransferAttributes | undefined;
            const attrs = raw?.attributes;
            if (!attrs) return false;

            // Simplified logic: consider it an internal transfer if both creditor and debtor names
            // exactly match the current account's holder name (or account.name) after normalization.
            const credName = attrs.creditor?.name;
            const debName = attrs.debtor?.name;
            if (!credName || !debName) return false;

            const normalize = (s: unknown) =>
              String(s).replace(/\s+/g, " ").trim().toLowerCase();

            const acctHolder =
              currentAccount.holderName || currentAccount.name || "";
            const nAcct = normalize(acctHolder);
            const nCred = normalize(credName);
            const nDeb = normalize(debName);

            if (nCred === nAcct && nDeb === nAcct) {
              tx.category = tx.category || "internal-transfer";
              tx.raw = { ...tx.raw, __internalTransfer: true } as Record<
                string,
                unknown
              >;
              return true;
            }

            return false;
          } catch {
            return false;
          }
        }

        // Deduplicate and insert
        const stepAdded: UnifiedTransaction[] = [];
        transactionSteps.push({
          accountId: account.id,
          since,
          added: stepAdded,
        });
        const existingIds = new Set(workingTransactions.map((t) => t.id));
        const newTransactions = mappedTransactions.filter((t) => {
          const id = t.id || createTransactionId(t);
          return !existingIds.has(id);
        });

        // Tag internal transfers for each new transaction
        for (const tx of newTransactions) {
          if (!tx.id) {
            tx.id = createTransactionId(tx);
          }

          // Detect and tag internal transfers using raw attributes
          detectAndTagInternalTransfer(tx, account);

          workingTransactions.push(tx);
          stepAdded.push(tx);
        }

        totalNewTransactions += newTransactions.length;
        syncedAccounts++;
      } catch (accountError) {
        // One failing account must not abort the others. The `since` lookup
        // only considers `success` runs, so this account is refetched next
        // time (dedup makes that safe).
        const message = redactCookie(
          accountError instanceof Error
            ? accountError.message
            : String(accountError),
          credentials
        );
        console.error(`[Sync] Account ${account.id} failed:`, message);
        accountErrors.push({
          accountId: account.id,
          accountName: account.name,
          message,
        });
      }
    }

    const failed = accountErrors.length > 0;
    const status: SyncMetadata["status"] = !failed
      ? "success"
      : syncedAccounts > 0
        ? "partial"
        : "error";

    const metadata: SyncMetadata = {
      institutionId: adapter.institutionId,
      lastSyncAt: startTime.toISOString(),
      accountsSynced: syncedAccounts,
      transactionsFetched: totalFetched,
      newTransactions: totalNewTransactions,
      status,
      ...(failed
        ? {
            error: accountErrors
              .map((e) => `${e.accountName}: ${e.message}`)
              .join("; "),
            accountErrors,
          }
        : {}),
      durationMs: Date.now() - startTime.getTime(),
    };

    const saved = await updateDb((draft) => {
      for (const account of accountUpserts) {
        const idx = draft.accounts.findIndex((a) => a.id === account.id);
        if (idx >= 0) draft.accounts[idx] = account;
        else draft.accounts.push(account);
      }
      draft.balances.push(...newBalances);
      // Same reconcile-then-insert order as before, per account. Removal is
      // by position against a plain mirror of the table, never by id (ids can
      // repeat, or be missing).
      let mirror = toPlain(draft.transactions) as UnifiedTransaction[];
      for (const step of transactionSteps) {
        const { kept, removedCount } = reconcilePendingTransactions(mirror, {
          accountId: step.accountId,
          since: step.since,
        });
        if (removedCount > 0) {
          const keptSet = new Set(kept);
          for (let i = mirror.length - 1; i >= 0; i--) {
            if (!keptSet.has(mirror[i])) draft.transactions.splice(i, 1);
          }
          mirror = kept;
        }
        draft.transactions.push(...step.added);
        mirror.push(...step.added);
      }
      draft.syncHistory.push(metadata);
      draft.meta.lastModifiedAt = new Date().toISOString();
    });

    if (!saved.success) {
      // Fetched data could not be stored: report it instead of crashing.
      return {
        ...metadata,
        accountsSynced: 0,
        newTransactions: 0,
        status: "error",
        error: saved.error ?? "The synced data could not be saved.",
      };
    }

    return metadata;
  } catch (error) {
    const metadata: SyncMetadata = {
      institutionId: adapter.institutionId,
      lastSyncAt: startTime.toISOString(),
      accountsSynced: 0,
      transactionsFetched: 0,
      newTransactions: 0,
      status: "error",
      error: redactCookie(
        error instanceof Error ? error.message : String(error),
        credentials
      ),
      durationMs: Date.now() - startTime.getTime(),
    };

    // Best effort: a failed save must not hide the sync error itself.
    await updateDb((draft) => {
      draft.syncHistory.push(metadata);
    });

    return metadata;
  }
}
