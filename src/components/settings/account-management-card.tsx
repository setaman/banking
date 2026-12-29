"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  CreditCard,
  Landmark,
  MoreVertical,
  PiggyBank,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { EntityList, EntityRow } from "@/components/shared/entity-row";
import { SettingsPanel } from "@/components/shared/settings-section";
import { useSync } from "@/contexts/sync-context";
import { closeAccount, reactivateAccount } from "@/actions/accounts.actions";
import type { UnifiedAccount } from "@/lib/banking/types";
import { formatDate } from "@/lib/format";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AccountManagementCardProps {
  accounts: UnifiedAccount[];
  activeAccountIds: Set<string>;
  onChanged?: () => void | Promise<void>;
}

type DialogAction =
  | { type: "close"; account: UnifiedAccount }
  | { type: "reactivate"; account: UnifiedAccount };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getAccountIcon(type: UnifiedAccount["type"]): React.ReactElement {
  switch (type) {
    case "savings":
      return <PiggyBank />;
    case "credit":
      return <CreditCard />;
    default:
      return <Landmark />;
  }
}

/** "DE89 •••• •••• 3000": only the first four and last four characters. */
function maskIban(iban?: string): string {
  if (!iban) return "";
  if (iban.length <= 8) return iban;
  return `${iban.slice(0, 4)} •••• •••• ${iban.slice(-4)}`;
}

function formatAccountType(type: UnifiedAccount["type"]): string {
  switch (type) {
    case "checking":
      return "Checking";
    case "savings":
      return "Savings";
    case "credit":
      return "Credit";
    case "investment":
      return "Investment";
    default:
      return type;
  }
}

/** Short institution names read as a name ("DKB"); anything else as "Your bank". */
function institutionName(account: UnifiedAccount): string {
  const id = account.institutionId;
  return id.length > 0 && id.length <= 5 ? id.toUpperCase() : "Your bank";
}

/** The row's first control (the one focus returns to). */
function findRowTrigger(id: string): HTMLElement | null {
  const rows = document.querySelectorAll<HTMLElement>("[data-entity-row]");
  for (const row of rows) {
    if (row.dataset.entityRow === id) {
      return row.querySelector<HTMLElement>("[data-entity-trigger]");
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Accounts panel (spec 9.6, 7.34): one entity row per account. A stale account
 * (the bank stopped returning it) carries an inline question; closed ones are
 * muted with a Reactivate button; the rest have a kebab menu.
 */
export function AccountManagementCard({
  accounts,
  activeAccountIds,
  onChanged,
}: AccountManagementCardProps): React.JSX.Element {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<DialogAction | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dismissed, setDismissed] = React.useState<ReadonlySet<string>>(
    () => new Set()
  );
  const submittingRef = React.useRef(false);
  const focusRowRef = React.useRef<string | null>(null);

  // A sync reloads the list too. That must not pull focus to a row left over
  // from an earlier, cancelled dialog.
  const { dataVersion } = useSync();
  React.useEffect(() => {
    focusRowRef.current = null;
  }, [dataVersion]);

  // Focus goes to the row's first control after its state changed. The old
  // control (a menu button, an answered question) may have been replaced.
  const returnFocusRef = React.useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      get current(): HTMLElement | null {
        return focusRowRef.current ? findRowTrigger(focusRowRef.current) : null;
      },
      set current(_value: HTMLElement | null) {
        /* read-only view */
      },
    }),
    []
  );

  React.useEffect(() => {
    const id = focusRowRef.current;
    if (!id) return;
    const handle = requestAnimationFrame(() => {
      const trigger = findRowTrigger(id);
      if (trigger) {
        trigger.focus();
        focusRowRef.current = null;
      }
    });
    return () => cancelAnimationFrame(handle);
  }, [accounts, activeAccountIds, dismissed]);

  const ask = (action: DialogAction): void => {
    focusRowRef.current = action.account.id;
    setDialog(action);
    setDialogOpen(true);
  };

  const handleConfirm = async (): Promise<void> => {
    if (!dialog || submittingRef.current) return;
    submittingRef.current = true;
    const { type, account } = dialog;

    try {
      const result =
        type === "close"
          ? await closeAccount(account.id)
          : await reactivateAccount(account.id);

      if (result.success) {
        toast.success(
          type === "close" ? "Account closed" : "Account reactivated",
          {
            description:
              type === "close"
                ? `${account.name} is now hidden from your total balance and charts.`
                : `${account.name} is now included in your total balance and charts.`,
          }
        );
        await onChanged?.();
        router.refresh();
      } else {
        toast.error(
          type === "close"
            ? "Could not close account"
            : "Could not reactivate account",
          { description: result.error }
        );
      }
    } catch (err) {
      toast.error("Something went wrong", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      submittingRef.current = false;
    }
  };

  const keepActive = (account: UnifiedAccount): void => {
    focusRowRef.current = account.id;
    setDismissed((prev) => new Set(prev).add(account.id));
    toast.info(`${account.name} will stay active.`);
  };

  if (accounts.length === 0) {
    return (
      <SettingsPanel>
        <EmptyState
          level="panel"
          icon={Landmark}
          title="No accounts yet"
          description="Connect your bank and run a sync. Your accounts appear here."
        />
      </SettingsPanel>
    );
  }

  return (
    <>
      <SettingsPanel>
        <EntityList aria-label="Bank accounts">
          {accounts.map((account) => {
            const isActive = activeAccountIds.has(account.id);
            const isClosed = account.status === "closed";
            const isStale = !isActive && !isClosed;
            const needsDecision = isStale && !dismissed.has(account.id);
            const seen = account.lastSeenAt ?? account.lastSyncedAt;
            const seenLabel = seen ? formatDate(seen) : "";

            let badge: React.ReactNode = null;
            if (isClosed) {
              badge = <Badge variant="neutral">Closed</Badge>;
            } else if (needsDecision) {
              badge = (
                <Badge variant="warning">
                  <TriangleAlert aria-hidden="true" />
                  {seenLabel
                    ? `Not seen since ${seenLabel}`
                    : "Not seen lately"}
                </Badge>
              );
            }

            let actions: React.ReactNode = null;
            if (isClosed) {
              actions = (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-entity-trigger
                  aria-label={`Reactivate ${account.name}`}
                  onClick={() => ask({ type: "reactivate", account })}
                >
                  Reactivate
                </Button>
              );
            } else if (!needsDecision) {
              actions = (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      data-entity-trigger
                      aria-label={`Options for ${account.name}`}
                    >
                      <MoreVertical aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => ask({ type: "close", account })}
                    >
                      <Archive aria-hidden="true" />
                      Mark as closed
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }

            return (
              <EntityRow
                key={account.id}
                id={account.id}
                icon={getAccountIcon(account.type)}
                title={account.name}
                badge={badge}
                meta={[formatAccountType(account.type), maskIban(account.iban)]
                  .filter(Boolean)
                  .join(", ")}
                muted={isClosed}
                actions={actions}
                actionsEnd={!isClosed}
                question={
                  needsDecision
                    ? `${institutionName(account)} stopped returning this account. Has it been closed?`
                    : undefined
                }
                questionActions={
                  needsDecision ? (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        data-entity-trigger
                        onClick={() => ask({ type: "close", account })}
                      >
                        Mark as closed
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => keepActive(account)}
                      >
                        Keep active
                      </Button>
                    </>
                  ) : undefined
                }
              />
            );
          })}
        </EntityList>
      </SettingsPanel>

      <ConfirmDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) setDialogOpen(false);
        }}
        title={
          dialog?.type === "reactivate"
            ? `Reactivate ${dialog.account.name}?`
            : `Mark ${dialog?.account.name ?? "this account"} as closed?`
        }
        description={
          dialog?.type === "reactivate"
            ? "It counts in your total balance and charts again, using its last known balance."
            : "It disappears from your total balance and charts. Its transactions are kept, and you can reactivate it here at any time."
        }
        confirmLabel={
          dialog?.type === "reactivate" ? "Reactivate" : "Mark as closed"
        }
        returnFocusRef={returnFocusRef}
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}
