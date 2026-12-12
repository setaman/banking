"use client";

import * as React from "react";
import { AlertCircle, Check, RefreshCw } from "lucide-react";

import { LoadingRing } from "@/components/shared/loading-ring";
import { SyncDialog } from "@/components/sync-dialog";
import { Button } from "@/components/ui/button";
import { useDemoMode } from "@/contexts/demo-context";
import { useSync } from "@/contexts/sync-context";
import { cn } from "@/lib/utils";

/**
 * Sidebar "Sync now" button (spec 7.1): bordered, with a loading ring while it
 * runs. It opens the paste-cookie dialog; a failed sync turns it into "Sync
 * failed" and the dialog shows the error.
 */
export function SyncButton({
  placement = "sidebar",
}: {
  /** `header`: secondary small button for a page header (Sync history). */
  placement?: "sidebar" | "header";
}) {
  const { isSyncing, syncStatus, syncError } = useSync();
  const { isDemoMode } = useDemoMode();
  const [isOpen, setIsOpen] = React.useState(false);
  const header = placement === "header";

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
        onClick={() => setIsOpen(true)}
        disabled={isSyncing || isDemoMode}
        aria-haspopup="dialog"
        title={
          isDemoMode ? "Syncing is paused while demo data is on" : undefined
        }
      >
        {icon}
        {label}
      </Button>

      <SyncDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}
