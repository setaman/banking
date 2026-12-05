import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

export interface StarterItem {
  id: string;
  /** 14px 500 title: the question, or the what-if type. */
  title: string;
  /** 12px muted line: what it does or will show. */
  description: string;
  /** Sandbox variant: leading 16px type icon. */
  icon?: LucideIcon;
}

interface StarterSuggestionsProps {
  /**
   * `assistant`: 2-column grid (one on phone), no icons, max 720px.
   * `sandbox`: one column, leading icon and trailing primary plus.
   */
  variant: "assistant" | "sandbox";
  items: readonly StarterItem[];
  /** Fires at once on activation (sends the question, adds the rule). */
  onSelect: (id: string) => void;
  /** Accessible name of the list. */
  label?: string;
  className?: string;
}

/** Starter suggestions (spec 7.45): the first action on an empty page. */
export function StarterSuggestions({
  variant,
  items,
  onSelect,
  label = "Suggestions",
  className,
}: StarterSuggestionsProps): React.JSX.Element {
  const sandbox = variant === "sandbox";
  return (
    <ul
      aria-label={label}
      className={cn(
        "bk-starters",
        !sandbox && "bk-starters--assistant",
        className
      )}
    >
      {items.map((item) => {
        const Icon = sandbox ? item.icon : undefined;
        return (
          <li key={item.id}>
            <button
              type="button"
              className="bk-starter"
              onClick={() => onSelect(item.id)}
            >
              {Icon ? (
                <Icon
                  className="bk-starter-icon"
                  size={16}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : null}
              <span className="bk-starter-body">
                <span className="bk-starter-title">{item.title}</span>
                <span className="bk-starter-desc">{item.description}</span>
              </span>
              {sandbox ? (
                <Plus
                  className="bk-starter-plus"
                  size={18}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
