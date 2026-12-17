"use client";

import * as React from "react";
import { useTheme } from "next-themes";

import { DemoSwitch } from "@/components/demo-toggle";
import { SegmentedControl } from "@/components/shared/segmented-control";
import {
  SettingsPanel,
  SettingsRow,
} from "@/components/shared/settings-section";

type ThemeChoice = "dark" | "light";

const THEME_OPTIONS = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;

/**
 * Settings > Preferences (spec 9.6): theme as a segmented control and demo
 * data as a switch. Both mirror the sidebar controls: theme goes through
 * next-themes, demo data through `DemoContext` (via `DemoSwitch`).
 */
export function PreferencesPanel(): React.JSX.Element {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setMounted(true);
  }, []);

  const current: ThemeChoice =
    mounted && resolvedTheme === "light" ? "light" : "dark";

  return (
    <SettingsPanel aria-label="Preferences">
      <SettingsRow
        label="Theme"
        description="Applies everywhere, including the sidebar switch."
      >
        {(a) => (
          <SegmentedControl
            options={THEME_OPTIONS}
            value={current}
            disabled={!mounted}
            onValueChange={(v) => setTheme(v)}
            aria-labelledby={a["aria-labelledby"]}
            aria-describedby={a["aria-describedby"]}
          />
        )}
      </SettingsRow>
      <SettingsRow
        label="Demo data"
        description="Shows sample accounts and transactions instead of your own. Syncing pauses while demo data is on."
      >
        {(a) => <DemoSwitch aria-labelledby={a["aria-labelledby"]} />}
      </SettingsRow>
    </SettingsPanel>
  );
}
