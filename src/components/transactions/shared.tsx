import type { JSX } from "react";
import {
  ShoppingCart,
  Home,
  CreditCard,
  Bus,
  Film,
  Heart,
  ShoppingBag,
  Coffee,
  Repeat,
  TrendingUp,
  MoreHorizontal,
} from "lucide-react";

/** Columns the transactions table can be sorted by (the `sort` query param). */
export type SortField =
  | "date"
  | "description"
  | "counterparty"
  | "category"
  | "amount"
  | "account";

/** Sort direction (the `dir` query param). */
export type SortDirection = "asc" | "desc";

/** Text colour class for a signed transaction amount. */
export const getAmountColor = (amount: number): string => {
  if (amount < 0) return "text-red-500 dark:text-red-400";
  if (amount > 0) return "text-green-500 dark:text-green-400";
  return "text-foreground";
};

/** Icon element for a derived transaction category. */
export const getCategoryIcon = (category: string): JSX.Element => {
  const iconClass = "h-4 w-4";
  switch (category) {
    case "Groceries":
      return <ShoppingCart className={iconClass} />;
    case "Rent":
      return <Home className={iconClass} />;
    case "Bills":
      return <CreditCard className={iconClass} />;
    case "Transport":
      return <Bus className={iconClass} />;
    case "Entertainment":
      return <Film className={iconClass} />;
    case "Healthcare":
      return <Heart className={iconClass} />;
    case "Shopping":
      return <ShoppingBag className={iconClass} />;
    case "Dining":
      return <Coffee className={iconClass} />;
    case "Subscriptions":
      return <Repeat className={iconClass} />;
    case "Income":
      return <TrendingUp className={iconClass} />;
    default:
      return <MoreHorizontal className={iconClass} />;
  }
};
