"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sora 600 17px title: the question ("Delete scenario Car and ETF plan?"). */
  title: string;
  /** 14px secondary description: what happens, what stays. */
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` renders the confirm button as the destructive button. */
  tone?: "default" | "danger";
  onConfirm: () => void;
  /**
   * Element that gets focus when the dialog closes (the menu button the dialog
   * was opened from). A dialog opened from a menu item has no live opener
   * once the menu unmounts, so pass the menu button ref here.
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Confirm dialog (spec 7.14) over the alert dialog primitive: focus is trapped
 * and starts on Cancel, Escape cancels, and focus returns to the opener.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  returnFocusRef,
}: ConfirmDialogProps): React.ReactElement {
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          cancelRef.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          const target = returnFocusRef?.current;
          if (target) {
            e.preventDefault();
            target.focus();
          }
        }}
      >
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogPrimitive.Title className="bk-dialog-title">
            {title}
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="bk-dialog-desc">
            {description}
          </AlertDialogPrimitive.Description>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} variant="secondary">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={tone === "danger" ? "destructive" : "default"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
