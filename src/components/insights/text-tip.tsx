"use client";

import { useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TextTipProps {
  /** Extra information about the text. */
  readonly tip: string;
  readonly children: React.ReactNode;
}

/** Card text that reveals more on hover, keyboard focus or tap. */
export function TextTip({ tip, children }: TextTipProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="bk-tiptext"
          // Radix closes on click; preventDefault keeps a tap opening it.
          onClick={(e) => {
            e.preventDefault();
            setOpen(true);
          }}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent sideOffset={4}>{tip}</TooltipContent>
    </Tooltip>
  );
}
