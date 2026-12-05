"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CloudOff, RefreshCw } from "lucide-react";
import { useSync } from "@/contexts/sync-context";
import { useDemoMode } from "@/contexts/demo-context";
import { LoadingRing } from "@/components/shared/loading-ring";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SyncErrorDetails } from "@/components/sync-error-details";

/**
 * Sidebar "Sync now" button (spec 7.1): bordered, with a loading ring while it
 * runs. A failed sync turns it into "Sync failed" and opens the error dialog.
 */
export function SyncButton({
  placement = "sidebar",
}: {
  /** `header`: secondary small button for a page header (Sync history). */
  placement?: "sidebar" | "header";
}) {
  const {
    isSyncing,
    syncStatus,
    syncError,
    triggerManualSync,
    hasCredentials,
    syncHistory,
  } = useSync();
  const { isDemoMode } = useDemoMode();
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const header = placement === "header";

  // Auto-open the details dialog on error
  React.useEffect(() => {
    if (syncStatus === "error" && syncError) {
      setIsOpen(true);
    }
  }, [syncStatus, syncError]);

  const handleSync = async () => {
    if (isSyncing || isDemoMode) return;
    setIsOpen(false);
    await triggerManualSync();
    router.refresh();
  };

  // No credentials and not in an error state: go to Settings instead of syncing
  if (!hasCredentials && syncStatus !== "error") {
    return (
      <Button
        variant={header ? "secondary" : "outline"}
        size="sm"
        className={cn(!header && "text-text-secondary w-full")}
        onClick={() => router.push("/settings")}
      >
        <CloudOff aria-hidden="true" />
        Connect bank
      </Button>
    );
  }

  const hasError = syncStatus === "error" && !!syncError;

  let icon: React.ReactNode = <RefreshCw aria-hidden="true" />;
  let label = "Sync now";
  if (isSyncing) {
    icon = <LoadingRing className="size-3.5" />;
    label = "Syncing";
  } else if (hasError) {
    icon = <AlertCircle aria-hidden="true" />;
    label = "Sync failed";
  } else if (syncStatus === "success") {
    icon = <Check className="text-positive" aria-hidden="true" />;
    label = "Synced";
  }

  return (
    <>
      <Button
        variant={header ? "secondary" : "outline"}
        size="sm"
        className={cn(
          !header && "text-text-secondary w-full",
          hasError && "text-negative"
        )}
        onClick={hasError ? () => setIsOpen(true) : handleSync}
        disabled={isSyncing || isDemoMode}
        aria-haspopup={hasError ? "dialog" : undefined}
        title={
          isDemoMode ? "Syncing is paused while demo data is on" : undefined
        }
      >
        {icon}
        {label}
      </Button>

      {hasError && (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Sync failed</DialogTitle>
              <DialogDescription>
                Your accounts were not updated. Nothing was lost.
              </DialogDescription>
            </DialogHeader>
            <SyncErrorDetails
              error={syncError}
              onRetry={handleSync}
              syncHistory={syncHistory}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
