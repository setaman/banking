import {
  Bus,
  Coffee,
  CreditCard,
  Film,
  Heart,
  Home,
  MoreHorizontal,
  Plane,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { categoryBgClass, categoryColorVar } from "@/lib/stats/category-colors";
import { cn } from "@/lib/utils";

interface CategoryMarkerProps {
  /** Category name ("Groceries", "Other", "Income"…); unknown maps to Other. */
  category: string;
  className?: string;
}

/**
 * 8px square category marker (spec 7.18) for tables, legends, chips and
 * filter lists. Decorative: always put the category name beside it.
 */
export function CategoryMarker({
  category,
  className,
}: CategoryMarkerProps): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className={cn("bk-cat-marker", categoryBgClass(category), className)}
    />
  );
}

const ICONS: Readonly<Record<string, LucideIcon>> = {
  Groceries: ShoppingCart,
  Rent: Home,
  Bills: CreditCard,
  Transport: Bus,
  Entertainment: Film,
  Healthcare: Heart,
  Shopping: ShoppingBag,
  Dining: Coffee,
  Travel: Plane,
  Subscriptions: Repeat,
  Income: TrendingUp,
};

/** 16px stroke icon for a category (falls back to the "more" dots). */
export function categoryIcon(category: string): LucideIcon {
  return ICONS[category] ?? MoreHorizontal;
}

interface CategoryIconProps {
  category: string;
  className?: string;
}

/**
 * 32px category icon circle. Phone transaction rows only (spec 7.32); desktop
 * always uses `CategoryMarker`. Decorative.
 */
export function CategoryIcon({
  category,
  className,
}: CategoryIconProps): React.JSX.Element {
  const Icon = ICONS[category] ?? MoreHorizontal;
  return (
    <span
      aria-hidden="true"
      className={cn("bk-cat-icon", className)}
      style={{ color: categoryColorVar(category) }}
    >
      <Icon strokeWidth={2} />
    </span>
  );
}
