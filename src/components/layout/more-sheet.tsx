"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { SlidersHorizontal } from "lucide-react";

import { SyncButton } from "@/components/sync-button";
import { SyncStatus } from "@/components/sync-status";

import { MORE_ITEMS, PREFERENCES_HREF, isActivePath } from "./nav-data";

interface MoreSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Distance in px from the viewport bottom to the top of the tab bar. */
  readonly offsetBottom: number;
  /** The More tab button; `DialogPrimitive.Trigger` wires focus return to it. */
  readonly children: React.ReactNode;
}

/**
 * Phone "More" bottom sheet (spec 9.8). Modal dialog labelled "More": focus
 * moves in, Tab is trapped, Escape and outside tap close, and focus returns
 * to the trigger. It sits above the tab bar.
 */
export function MoreSheet({
  open,
  onOpenChange,
  offsetBottom,
  children,
}: MoreSheetProps): React.JSX.Element {
  const pathname = usePathname();
  const close = (): void => onOpenChange(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="bk-sheet-overlay" />
        <DialogPrimitive.Content
          className="bk-sheet"
          style={
            { "--bk-sheet-bottom": `${offsetBottom}px` } as React.CSSProperties
          }
          aria-describedby={undefined}
          aria-modal="true"
        >
          <DialogPrimitive.Title className="bk-sr-only">
            More
          </DialogPrimitive.Title>

          <ul className="bk-sheet-links">
            {MORE_ITEMS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="bk-sheet-link"
                  aria-current={
                    isActivePath(pathname, href) ? "page" : undefined
                  }
                  onClick={close}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="bk-sheet-sync">
            <SyncStatus />
            <SyncButton />
          </div>

          <Link
            href={PREFERENCES_HREF}
            className="bk-sheet-link bk-sheet-link--prefs"
            onClick={close}
          >
            <SlidersHorizontal aria-hidden="true" />
            Preferences
          </Link>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
