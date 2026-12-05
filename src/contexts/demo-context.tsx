"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { enableDemoMode, disableDemoMode } from "@/actions/demo.actions";

interface DemoContextValue {
  isDemoMode: boolean;
  enableDemo: () => Promise<void>;
  disableDemo: () => Promise<void>;
  isLoading: boolean;
}

const DemoContext = React.createContext<DemoContextValue | undefined>(
  undefined
);

/**
 * Holds the demo-data flag. The server cookie `bk-demo-mode` is the only
 * source of truth; the root layout passes its value in as `initialDemoMode`.
 * After a toggle the router is refreshed so server components re-render, and
 * `DemoModeBoundary` remounts client pages so they refetch.
 */
export function DemoProvider({
  children,
  initialDemoMode = false,
}: {
  children: React.ReactNode;
  initialDemoMode?: boolean;
}) {
  const router = useRouter();
  const [isDemoModeActive, setIsDemoModeActive] =
    React.useState(initialDemoMode);
  const [isLoading, setIsLoading] = React.useState(false);

  const applyMode = React.useCallback(
    async (enable: boolean) => {
      setIsLoading(true);
      try {
        if (enable) {
          await enableDemoMode();
        } else {
          await disableDemoMode();
        }
        setIsDemoModeActive(enable);
        router.refresh();
      } catch (error) {
        console.error("Failed to switch demo mode:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const enableDemo = React.useCallback(() => applyMode(true), [applyMode]);
  const disableDemo = React.useCallback(() => applyMode(false), [applyMode]);

  const value = React.useMemo(
    () => ({
      isDemoMode: isDemoModeActive,
      enableDemo,
      disableDemo,
      isLoading,
    }),
    [isDemoModeActive, enableDemo, disableDemo, isLoading]
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoMode() {
  const context = React.useContext(DemoContext);
  if (context === undefined) {
    throw new Error("useDemoMode must be used within a DemoProvider");
  }
  return context;
}

/**
 * Remounts its children whenever the demo mode flips, so client pages that
 * fetch in effects load the new data without a manual reload.
 */
export function DemoModeBoundary({ children }: { children: React.ReactNode }) {
  const { isDemoMode } = useDemoMode();
  return (
    <React.Fragment key={isDemoMode ? "demo" : "real"}>
      {children}
    </React.Fragment>
  );
}
