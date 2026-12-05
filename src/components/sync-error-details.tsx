"use client";

import * as React from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { RotateCw, Settings } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { Button } from "@/components/ui/button";
import { getSyncErrorInfo } from "@/lib/banking/sync-error-map";
import type { SyncMetadata } from "@/lib/banking/types";
import { cn } from "@/lib/utils";

interface SyncErrorDetailsProps {
  error: string;
  onRetry: () => void;
  syncHistory?: SyncMetadata[];
  className?: string;
}

/**
 * Body of the sync error dialog (spec 7.14, 7.36): a negative callout with the
 * friendly title, what happened and the fix, the raw message in a log box
 * under "Technical details", and the fix as the primary action.
 */
export function SyncErrorDetails({
  error,
  onRetry,
  syncHistory,
  className,
}: SyncErrorDetailsProps) {
  const info = getSyncErrorInfo(error);
  const lastSuccessfulSync = syncHistory?.find((s) => s.status === "success");

  const retryButton = (
    <Button type="button" size="sm" onClick={onRetry}>
      <RotateCw aria-hidden="true" />
      Retry sync
    </Button>
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <Callout
        title={info.title}
        description={`${info.description} ${info.fix}`}
        technicalDetails={error}
        actions={
          info.fixInSettings ? (
            <Button asChild size="sm">
              <Link href="/settings">
                <Settings aria-hidden="true" />
                Open Settings
              </Link>
            </Button>
          ) : (
            retryButton
          )
        }
        onRetry={info.fixInSettings ? onRetry : undefined}
        retryLabel="Retry sync"
      />
      <p className="text-text-secondary text-sm">
        {lastSuccessfulSync
          ? `Last successful sync ${formatDistanceToNow(
              new Date(lastSuccessfulSync.lastSyncAt),
              { addSuffix: true }
            )}. `
          : null}
        <Link
          href="/sync-history"
          className="text-primary-text font-medium hover:underline"
        >
          View sync history
        </Link>
      </p>
    </div>
  );
}
