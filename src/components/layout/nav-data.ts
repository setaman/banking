import {
  Box,
  ChartNoAxesColumn,
  Clock,
  Ellipsis,
  LayoutDashboard,
  List,
  MessageCircle,
  Settings,
  type LucideIcon,
} from "lucide-react";

/** One navigation destination. Shared by the sidebar, tab bar and More sheet. */
export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
}

/** The seven routes, in sidebar order (spec 7.1). */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/insights", label: "Insights", icon: ChartNoAxesColumn },
  { href: "/transactions", label: "Transactions", icon: List },
  { href: "/sandbox", label: "Sandbox", icon: Box },
  { href: "/assistant", label: "Assistant", icon: MessageCircle },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/sync-history", label: "Sync history", icon: Clock },
] as const;

/** Tabs shown directly in the phone tab bar (the fifth tab is More). */
export const TAB_ITEMS: readonly NavItem[] = NAV_ITEMS.slice(0, 4);

/** Destinations that live behind the More tab (spec 9.8). */
export const MORE_ITEMS: readonly NavItem[] = NAV_ITEMS.slice(4);

export const MORE_ICON: LucideIcon = Ellipsis;

/** Section in Settings that holds theme and demo data (linked from More). */
export const PREFERENCES_HREF = "/settings#preferences";

/** True when `pathname` is `href` or a page below it. "/" matches only itself. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** True on the pages that live under More, so the More tab is current. */
export function isMorePath(pathname: string): boolean {
  return MORE_ITEMS.some((item) => isActivePath(pathname, item.href));
}
