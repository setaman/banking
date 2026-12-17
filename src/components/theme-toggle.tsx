"use client";

import * as React from "react";
import { useTheme } from "next-themes";

import { Switch } from "@/components/ui/switch";

/** Sidebar switch row "Dark theme" (spec 7.1). Applies app-wide via next-themes. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const id = React.useId();

  // useEffect only runs on the client, so now we can safely show the UI
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setMounted(true);
  }, []);

  return (
    <div className="text-text-secondary flex items-center justify-between gap-3 text-xs">
      <label htmlFor={id}>Dark theme</label>
      <Switch
        id={id}
        checked={mounted && resolvedTheme === "dark"}
        disabled={!mounted}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
      />
    </div>
  );
}
