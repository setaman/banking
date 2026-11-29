"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { DemoToggle } from "@/components/demo-toggle";
import { SyncButton } from "@/components/sync-button";
import { SyncStatus } from "@/components/sync-status";
import { ThemeToggle } from "@/components/theme-toggle";

import { NAV_ITEMS, isActivePath } from "./nav-data";

/**
 * Desktop and tablet sidebar (spec 7.1, 220px). Hidden on phone, where the
 * bottom tab bar takes over. The footer holds the sync and appearance controls.
 */
export function AppSidebar(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <aside className="bk-sidebar">
      <Link href="/" className="bk-logo" aria-label="BanKing, Dashboard">
        <span className="bk-logo-mark" aria-hidden="true">
          B
        </span>
        <span className="bk-logo-text">BanKing</span>
      </Link>

      <nav aria-label="Main navigation">
        <ul className="bk-nav">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="bk-nav-item"
                aria-current={isActivePath(pathname, href) ? "page" : undefined}
              >
                <Icon aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="bk-sidebar-spacer" />

      <div className="bk-sidebar-foot">
        <SyncStatus />
        <SyncButton />
        <div className="bk-sidebar-divider" />
        <DemoToggle />
        <ThemeToggle />
      </div>
    </aside>
  );
}
