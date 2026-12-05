"use client";

import * as React from "react";
import { useDemoMode } from "@/contexts/demo-context";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DemoSwitchProps {
  /** Id for the switch so an external label can point at it. */
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

/**
 * The demo-data switch with its confirmation alertdialog. Reads and writes
 * `DemoContext`, so every instance (sidebar, Settings > Preferences) stays in
 * step. Toggling never flips immediately: it asks first.
 */
export function DemoSwitch({
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: DemoSwitchProps) {
  const { isDemoMode, enableDemo, disableDemo, isLoading } = useDemoMode();
  const [mounted, setMounted] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<
    "enable" | "disable" | null
  >(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Switch
        id={id}
        checked={isDemoMode}
        disabled
        aria-label={ariaLabel ?? "Demo data"}
      />
    );
  }

  const handleToggleRequest = (checked: boolean) => {
    setPendingAction(checked ? "enable" : "disable");
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    if (pendingAction === "enable") {
      await enableDemo();
    } else {
      await disableDemo();
    }
    setShowConfirm(false);
    setPendingAction(null);
  };

  const handleCancel = () => {
    setShowConfirm(false);
    setPendingAction(null);
  };

  return (
    <>
      <Switch
        id={id}
        checked={isDemoMode}
        onCheckedChange={handleToggleRequest}
        disabled={isLoading}
        aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? "Demo data")}
        aria-labelledby={ariaLabelledBy}
      />

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction === "enable"
                ? "Enable Demo Mode?"
                : "Disable Demo Mode?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction === "enable"
                ? "This will switch to sample data. Your real banking data will be preserved and restored when you disable demo mode."
                : "This will switch back to your real banking data. Demo data will be preserved for later."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>
              {pendingAction === "enable" ? "Enable Demo" : "Show Real Data"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Sidebar switch row "Demo data" (spec 7.1). */
export function DemoToggle() {
  const id = React.useId();

  return (
    <div className="text-text-secondary flex items-center justify-between gap-3 text-xs">
      <label htmlFor={id}>Demo data</label>
      <DemoSwitch id={id} aria-label="Demo data" />
    </div>
  );
}
