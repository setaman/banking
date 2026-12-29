"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Callout } from "@/components/shared/callout";
import { CookieHelp } from "@/components/shared/cookie-help";
import { LoadingRing } from "@/components/shared/loading-ring";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDemoMode } from "@/contexts/demo-context";
import { useSync } from "@/contexts/sync-context";
import { getSyncErrorInfo } from "@/lib/banking/sync-error-map";

interface SyncDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Toast text after a successful sync. */
function describeNewTransactions(count: number): string {
  if (count === 0) return "No new transactions";
  return `${count} new ${count === 1 ? "transaction" : "transactions"}`;
}

/**
 * Paste-cookie dialog for a sync. The cookie lives only in this component's
 * state and in the call to the sync action: it is cleared as soon as the sync
 * resolves (success or error) and when the dialog closes. It is never stored.
 */
export function SyncDialog({
  open,
  onOpenChange,
}: SyncDialogProps): React.JSX.Element {
  const { isSyncing, syncStatus, syncError, triggerManualSync } = useSync();
  const { isDemoMode } = useDemoMode();
  const router = useRouter();
  const [cookie, setCookie] = React.useState("");
  // The launcher is outside the Dialog and not a DialogTrigger, so Radix cannot
  // restore focus to it: remember it when the dialog opens.
  const launcherRef = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      launcherRef.current = document.activeElement;
    }
  }, [open]);

  const handleOpenChange = (next: boolean): void => {
    if (!next) setCookie("");
    onOpenChange(next);
  };

  const canSync = cookie.trim().length > 0 && !isSyncing && !isDemoMode;

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    if (!canSync) return;
    const value = cookie.trim();
    let result;
    try {
      result = await triggerManualSync(value);
    } finally {
      setCookie("");
    }
    // Partial: some accounts synced, so refresh the data but keep the dialog
    // open to show the per-account errors.
    if (result.status === "success") {
      onOpenChange(false);
      toast.success("Accounts synced", {
        description: describeNewTransactions(result.newTransactions),
      });
    }
    // Server pages (Sync history). Client pages reload on `dataVersion`.
    if (result.status !== "error") router.refresh();
  };

  const info =
    syncStatus === "error" && syncError ? getSyncErrorInfo(syncError) : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          launcherRef.current?.focus();
        }}
      >
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-4"
        >
          <DialogHeader>
            <DialogTitle>Sync your accounts</DialogTitle>
            <DialogDescription>
              Paste your DKB session cookie to start. It is used for this sync
              only and never stored.
            </DialogDescription>
          </DialogHeader>

          {info && syncError ? (
            <Callout
              title={info.title}
              description={`${info.description} ${info.fix}`}
              technicalDetails={syncError}
            />
          ) : null}

          <div className="bk-field">
            <label htmlFor="sync-cookie" className="bk-field-label">
              Session cookie
            </label>
            <Input
              id="sync-cookie"
              type="password"
              placeholder="Paste your DKB session cookie"
              value={cookie}
              onChange={(e) => setCookie(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              data-1p-ignore
              data-lpignore="true"
              disabled={isSyncing}
              aria-invalid={info?.kind === "cookie" ? true : undefined}
            />
          </div>

          <CookieHelp />

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSync}
              title={
                isDemoMode
                  ? "Syncing is paused while demo data is on"
                  : undefined
              }
            >
              {isSyncing ? <LoadingRing className="size-3.5" /> : null}
              {isSyncing ? "Syncing" : "Sync now"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
