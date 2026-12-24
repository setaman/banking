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
  schedule();
  return () => clearTimeout(timer);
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
