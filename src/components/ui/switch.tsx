"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";

/**
 * Switch (spec 7.10): 36x20 track, no border, 16px white thumb inset 2px on
 * all sides, 16px travel, 150ms ease. One size only.
 */
function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-toggle-off inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-[background-color] duration-150 ease-[ease] disabled:cursor-not-allowed disabled:opacity-45",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none m-0.5 block size-4 rounded-full bg-white transition-transform duration-150 ease-[ease] data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
