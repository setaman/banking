import { CreditCard, PiggyBank, TrendingUp } from "lucide-react";

import { Panel } from "@/components/shared/panel";
import { splitMoney } from "@/lib/format";
import type { DashboardAccount } from "@/lib/stats/dashboard";

const ICONS = {
  savings: PiggyBank,
  investment: TrendingUp,
} as const;

interface AccountsTileProps {
  accounts: readonly DashboardAccount[];
}

/** Accounts tile (spec 9.1): one row per active account with its balance. */
export function AccountsTile({
  accounts,
}: AccountsTileProps): React.JSX.Element {
  return (
    <Panel
      title="Accounts"
      className="bk-span-4 bk-md-span-12 bk-accounts"
      id="dash-accounts"
    >
      <ul className="bk-accounts-list">
        {accounts.map((account) => {
          const Icon = ICONS[account.type as keyof typeof ICONS] ?? CreditCard;
          const { integer, fraction } = splitMoney(account.balance);
          return (
            <li key={account.id} className="bk-account-row">
              <div className="bk-account-icon">
                <Icon aria-hidden="true" />
              </div>
              <div>
                <div className="bk-account-name">{account.name}</div>
                <div className="bk-account-bal">
                  {integer}
                  <span className="bk-account-cents">{fraction}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
