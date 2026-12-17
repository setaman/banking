"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { MoreSheet } from "./more-sheet";
import { MORE_ICON, TAB_ITEMS, isActivePath, isMorePath } from "./nav-data";

/**
 * Phone bottom tab bar (spec 7.1, shown at 640px and below). Sticky and in
 * flow as the last child of the shell, so it never covers content. More is
 * current on Assistant, Settings and Sync history.
 */
export function MobileTabBar(): React.JSX.Element {
  const pathname = usePathname();
  const barRef = React.useRef<HTMLElement>(null);
  const [open, setOpen] = React.useState(false);
  const [offsetBottom, setOffsetBottom] = React.useState(0);
  const MoreIcon = MORE_ICON;

  const handleOpenChange = React.useCallback((next: boolean): void => {
    if (next && barRef.current) {
      const top = barRef.current.getBoundingClientRect().top;
      setOffsetBottom(Math.max(0, Math.round(window.innerHeight - top)));
    }
    setOpen(next);
  }, []);

  // Close on navigation, and when the viewport grows past the phone layout.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    const query = window.matchMedia("(min-width: 641px)");
    const onChange = (event: MediaQueryListEvent): void => {
      if (event.matches) setOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [open]);

  return (
    <nav ref={barRef} className="bk-bottombar" aria-label="Main navigation">
      <ul className="bk-bottombar-items">
        {TAB_ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="bk-bottombar-item"
              aria-current={isActivePath(pathname, href) ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
        <li>
          <MoreSheet
            open={open}
            onOpenChange={handleOpenChange}
            offsetBottom={offsetBottom}
          >
            <button
              type="button"
              className="bk-bottombar-item"
              aria-current={isMorePath(pathname) ? "page" : undefined}
            >
              <MoreIcon aria-hidden="true" />
              More
            </button>
          </MoreSheet>
        </li>
      </ul>
    </nav>
  );
}
