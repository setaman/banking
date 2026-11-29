"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toast host (spec 7.16): floating surface, 1px border, 8px radius, lg shadow
 * (set in globals.css, sonner ships unlayered CSS), 18px status icon.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="text-positive size-4.5" />,
        info: <InfoIcon className="text-info size-4.5" />,
        warning: <TriangleAlertIcon className="text-warning size-4.5" />,
        error: <OctagonXIcon className="text-destructive size-4.5" />,
        loading: (
          <Loader2Icon className="text-primary-text size-4.5 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--bk-floating)",
          "--normal-text": "var(--bk-text)",
          "--normal-border": "var(--bk-border)",
          "--border-radius": "var(--bk-r-sm)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
