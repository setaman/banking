"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { enableDemoMode, disableDemoMode } from "@/actions/demo.actions";

interface DemoContextValue {
  isDemoMode: boolean;
  /** Resolves true once the server confirmed the switch, false on failure. */
  enableDemo: () => Promise<boolean>;
  disableDemo: () => Promise<boolean>;
  isLoading: boolean;
  /** Message from the last failed switch; null when none (or dismissed). */
  error: string | null;
  clearError: () => void;
}

const DemoContext = React.createContext<DemoContextValue | undefined>(
  undefined
);

/**
 * Holds the demo-data flag. The server cookie `bk-demo-mode` is the only
 * source of truth; the root layout passes its value in as `initialDemoMode`.
 * The flag only changes after the server confirmed the switch; on failure it
 * stays where it was and `error` carries the reason. After a confirmed toggle
 * the router is refreshed so server components re-render, and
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
  const [error, setError] = React.useState<string | null>(null);

  const applyMode = React.useCallback(
    async (enable: boolean): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = enable
          ? await enableDemoMode()
          : await disableDemoMode();
        if (!result.success) {
          setError(
            result.error ?? "The data mode could not be switched. Try again."
          );
          return false;
        }
        setIsDemoModeActive(enable);
        router.refresh();
        return true;
      } catch (err) {
        console.error("Failed to switch demo mode:", err);
        setError("The data mode could not be switched. Try again.");
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const enableDemo = React.useCallback(() => applyMode(true), [applyMode]);
  const disableDemo = React.useCallback(() => applyMode(false), [applyMode]);
  const clearError = React.useCallback(() => setError(null), []);

  const value = React.useMemo(
    () => ({
      isDemoMode: isDemoModeActive,
      enableDemo,
      disableDemo,
      isLoading,
      error,
      clearError,
    }),
    [isDemoModeActive, enableDemo, disableDemo, isLoading, error, clearError]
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
