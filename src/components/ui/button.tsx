import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/*
 * Buttons (spec 7.7). Disabled (native `disabled` or `aria-disabled="true"`):
 * opacity 0.45, not-allowed cursor, no hover change. Hover styles are gated
 * with not-disabled / not-aria-disabled so they never apply while disabled.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:outline-destructive",
  {
    variants: {
      variant: {
        /* Primary */
        default:
          "bg-primary text-primary-foreground not-disabled:not-aria-disabled:hover:bg-primary-hover",
        /* Destructive (filled) */
        destructive:
          "bg-destructive text-destructive-foreground not-disabled:not-aria-disabled:hover:bg-destructive/90",
        /* Secondary: transparent with a 1px border */
        outline:
          "border bg-transparent text-foreground not-disabled:not-aria-disabled:hover:bg-muted",
        secondary:
          "border bg-transparent text-foreground not-disabled:not-aria-disabled:hover:bg-muted",
        /* Ghost and icon: transparent, secondary text */
        ghost:
          "bg-transparent text-text-secondary not-disabled:not-aria-disabled:hover:bg-muted not-disabled:not-aria-disabled:hover:text-foreground",
        link: "text-primary-text underline-offset-4 not-disabled:not-aria-disabled:hover:underline",
        /* Text button: actions and navigation, aligned to the content edge */
        text: "bg-transparent text-primary-text not-disabled:not-aria-disabled:hover:bg-muted",
        /* Destructive text button: placed apart from the main actions */
        "danger-text":
          "bg-transparent text-destructive not-disabled:not-aria-disabled:hover:bg-destructive-subtle",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-2.5 py-1 text-sm has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        /* Icon buttons: 32px minimum target, 40px on phone */
        /* Text button: pair with variant text / danger-text. Negative margin
           aligns the label with the content edge (spec 7.7). */
        text: "-mx-2 min-h-7 px-2 text-sm",
        icon: "size-8 max-sm:size-10",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
