"use client";

import { useMemo, useSyncExternalStore } from "react";
import { startOfDay } from "date-fns";

/** Start of the current local day, as epoch milliseconds. */
function readToday(): number {
  return startOfDay(new Date()).getTime();
}

/**
 * Notifies subscribers when the local day rolls over, so a tab left open past
 * midnight picks up the new "today" without a reload.
 */
function subscribeToday(notify: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = (): void => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1
    );
    timer = setTimeout(
      () => {
        notify();
        schedule();
      },
      nextMidnight.getTime() - now.getTime() + 50
    );
  };
  const refresh = (): void => {
    notify();
    clearTimeout(timer);
    schedule();
  };
  const onVisibility = (): void => {
    if (document.visibilityState === "visible") refresh();
  };
  schedule();
  // A timer can be swallowed by device sleep, so re-check on wake.
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("focus", refresh);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("focus", refresh);
  };
}

/**
 * Today at local midnight. The clock is read through an external-store
 * snapshot instead of during render, so the value is stable between renders
 * (one `Date` per day) and updates when the day changes.
 */
export function useToday(): Date {
  const time = useSyncExternalStore(subscribeToday, readToday, readToday);
  return useMemo(() => new Date(time), [time]);
}
