"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface MenuOption {
  value: string;
  /** Title of the choice (also used as the button value when selected). */
  label: string;
  /** Optional second line (12px muted): a description or a model name. */
  description?: React.ReactNode;
}

export interface MenuAction {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  onSelect: () => void;
  /** Negative text. Open a confirm dialog from `onSelect`. */
  destructive?: boolean;
  disabled?: boolean;
}

export interface MenuButtonProps {
  /** Key part of the two-part label (muted), for example "Scenario". Empty: no key part. */
  label: string;
  /** Muted 400 text after the current value (the model of an AI profile). */
  valueSuffix?: React.ReactNode;
  /** Accessible name of the trigger. Defaults to its visible text. */
  triggerLabel?: string;
  /** Choices listed as radio rows with a check on the current one. */
  options: readonly MenuOption[];
  value: string;
  onValueChange: (value: string) => void;
  /** Management actions listed after a separator. Destructive ones go last. */
  actions?: readonly MenuAction[];
  /** Caption at the top of the menu (12px 500 muted), for example "AI profile". */
  caption?: string;
  /** Accessible name of the menu. Defaults to the caption or the label. */
  menuLabel?: string;
  /** Shown when `value` matches no option. */
  placeholder?: string;
  align?: "start" | "center" | "end";
  disabled?: boolean;
  className?: string;
  /** Ref to the trigger, so a confirm dialog can return focus to it. */
  ref?: React.Ref<HTMLButtonElement>;
}

/**
 * Menu button (spec 7.13) over the dropdown menu primitive. The two-part label
 * shows the key muted and the current value in full text. Escape and outside
 * click close the menu; focus moves into it on open and back to the button on
 * close (handled by the primitive). The width is 264 to 288px, full width
 * minus a 16px gutter on phone.
 */
export function MenuButton({
  label,
  valueSuffix,
  triggerLabel,
  options,
  value,
  onValueChange,
  actions = [],
  caption,
  menuLabel,
  placeholder = "None",
  align = "end",
  disabled,
  className,
  ref,
}: MenuButtonProps): React.ReactElement {
  const current = options.find((o) => o.value === value);
  const normal = actions.filter((a) => !a.destructive);
  const destructive = actions.filter((a) => a.destructive);

  const renderAction = (a: MenuAction): React.ReactElement => (
    <DropdownMenuPrimitive.Item
      key={a.key}
      disabled={a.disabled}
      className={cn("bk-menu-item", a.destructive && "bk-menu-item--danger")}
      onSelect={a.onSelect}
    >
      {a.icon}
      {a.label}
    </DropdownMenuPrimitive.Item>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={ref}
        disabled={disabled}
        aria-label={triggerLabel}
        className={cn("bk-menu-btn", className)}
      >
        {label ? <span className="bk-menu-btn-k">{label}</span> : null}
        <span className="bk-menu-btn-v">{current?.label ?? placeholder}</span>
        {valueSuffix ? (
          <span className="bk-menu-btn-k bk-menu-btn-suffix">
            {valueSuffix}
          </span>
        ) : null}
        <ChevronDown className="bk-menu-btn-chev" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        collisionPadding={16}
        aria-label={menuLabel ?? caption ?? (label || triggerLabel)}
        className="w-72 max-w-(--radix-dropdown-menu-content-available-width) min-w-66 rounded-md p-0 py-1 max-sm:w-(--radix-dropdown-menu-content-available-width)"
      >
        {caption ? (
          <DropdownMenuPrimitive.Label className="bk-menu-caption">
            {caption}
          </DropdownMenuPrimitive.Label>
        ) : null}
        <DropdownMenuPrimitive.RadioGroup
          value={value}
          onValueChange={onValueChange}
        >
          {options.map((o) => (
            <DropdownMenuPrimitive.RadioItem
              key={o.value}
              value={o.value}
              className="bk-menu-item"
            >
              <span className="bk-menu-item-body">
                <span className="bk-menu-item-title">{o.label}</span>
                {o.description ? (
                  <span className="bk-menu-item-desc">{o.description}</span>
                ) : null}
              </span>
              <DropdownMenuPrimitive.ItemIndicator asChild>
                <Check className="bk-menu-item-check" aria-hidden="true" />
              </DropdownMenuPrimitive.ItemIndicator>
            </DropdownMenuPrimitive.RadioItem>
          ))}
        </DropdownMenuPrimitive.RadioGroup>
        {normal.length > 0 ? (
          <>
            <DropdownMenuPrimitive.Separator className="bk-menu-sep" />
            {normal.map(renderAction)}
          </>
        ) : null}
        {destructive.length > 0 ? (
          <>
            <DropdownMenuPrimitive.Separator className="bk-menu-sep" />
            {destructive.map(renderAction)}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
