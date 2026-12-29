"use client";

import { useEffect, useState } from "react";

import { getAccounts, getActiveAccountIds } from "@/actions/accounts.actions";
import { AccountManagementCard } from "@/components/settings/account-management-card";
import { AiProviderCard } from "@/components/settings/ai-provider-card";
import { BankConnectionCard } from "@/components/settings/bank-connection-card";
import { PreferencesPanel } from "@/components/settings/preferences-panel";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsSection } from "@/components/shared/settings-section";
import { useSync } from "@/contexts/sync-context";
import type { UnifiedAccount } from "@/lib/banking/types";

/**
 * Settings (spec 9.6): Bank connection, Accounts, AI assistant, Preferences.
 * `#preferences` is the anchor the phone More sheet links to.
 */
export default function SettingsPage() {
  const [accounts, setAccounts] = useState<UnifiedAccount[]>([]);
  const [activeAccountIds, setActiveAccountIds] = useState<Set<string>>(
    new Set()
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const { dataVersion } = useSync();

  useEffect(() => {
    let cancelled = false;
    // Set together: a new account without its active flag would read as stale.
    Promise.all([getAccounts(), getActiveAccountIds()])
      .then(([fetchedAccounts, fetchedActiveIds]) => {
        if (cancelled) return;
        setAccounts(fetchedAccounts);
        setActiveAccountIds(fetchedActiveIds);
      })
      .catch((err: unknown) =>
        console.error("Failed to fetch accounts for settings:", err)
      );
    return () => {
      cancelled = true;
    };
  }, [refreshKey, dataVersion]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Bank connection, accounts and the AI assistant. Everything here is stored on this computer."
      />
      <div className="bk-set">
        <SettingsSection
          id="bank-connection"
          title="Bank connection"
          description="BanKing reads your accounts and transactions from DKB, using the session cookie of a browser where you are logged in."
        >
          <BankConnectionCard />
        </SettingsSection>

        <SettingsSection
          id="accounts"
          title="Accounts"
          description="Accounts found at your bank. Closing one hides it from your total balance and charts. Its history is always kept, and you can reactivate it."
        >
          <AccountManagementCard
            accounts={accounts}
            activeAccountIds={activeAccountIds}
            onChanged={() => setRefreshKey((k) => k + 1)}
          />
        </SettingsSection>

        <SettingsSection
          id="ai-assistant"
          title="AI assistant"
          description="Connect one or more AI providers with your own API key, run a model on this computer with Ollama, or use your Claude subscription through Claude Code on this computer. The active profile answers in Assistant."
        >
          <AiProviderCard />
        </SettingsSection>

        <SettingsSection
          id="preferences"
          title="Preferences"
          description="How BanKing looks and which data it shows. The same switches sit at the bottom of the sidebar."
        >
          <PreferencesPanel />
        </SettingsSection>
      </div>
    </>
  );
}
