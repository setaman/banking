"use client";

import * as React from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Check,
  CloudOff,
  Eye,
  EyeOff,
  Landmark,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { testConnectionAction } from "@/actions/credentials.actions";
import { Callout } from "@/components/shared/callout";
import { CookieHelp } from "@/components/shared/cookie-help";
import { LoadingRing } from "@/components/shared/loading-ring";
import {
  SettingsNote,
  SettingsPanel,
  SettingsRow,
} from "@/components/shared/settings-section";
import { SyncDialog } from "@/components/sync-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useDemoMode } from "@/contexts/demo-context";
import { useSync } from "@/contexts/sync-context";
import { getSyncErrorInfo } from "@/lib/banking/sync-error-map";
import type { SyncMetadata } from "@/lib/banking/types";
import { formatDate } from "@/lib/format";

type ConnectionState = "not-connected" | "connected" | "syncing" | "failed";

interface TestMessage {
  readonly ok: boolean;
  readonly text: string;
}

/** `28 Nov 2026, 14:32` in the viewer's time zone. */
function formatDateTime(input: string | Date): string {
  const d = typeof input === "string" ? new Date(input) : input;
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${formatDate(d)}, ${time}`;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Settings > Bank connection (spec 7.35, 9.6): connection status block with
 * its states, a "Test connection" field and the privacy note. The session
 * cookie is entered in the sync dialog at sync time and is never stored; the
 * test field keeps it in local state only and clears it after the test.
 * A failed sync shows a negative callout with the fix first.
 */
export function BankConnectionCard(): React.JSX.Element {
  const { isSyncing, syncStatus, syncError, lastSyncAt, syncHistory } =
    useSync();
  const { isDemoMode } = useDemoMode();

  const [syncOpen, setSyncOpen] = React.useState(false);
  const [cookie, setCookie] = React.useState("");
  const [revealed, setRevealed] = React.useState(false);
  const [testMessage, setTestMessage] = React.useState<TestMessage | null>(
    null
  );
  const [isTesting, setIsTesting] = React.useState(false);

  // ---- derived state -------------------------------------------------------

  const latestRecord = React.useMemo<SyncMetadata | null>(() => {
    if (syncHistory.length === 0) return null;
    return syncHistory.reduce((a, b) => (b.lastSyncAt > a.lastSyncAt ? b : a));
  }, [syncHistory]);

  const lastSuccess = React.useMemo<SyncMetadata | null>(() => {
    const ok = syncHistory.filter((s) => s.status === "success");
    if (ok.length === 0) return null;
    return ok.reduce((a, b) => (b.lastSyncAt > a.lastSyncAt ? b : a));
  }, [syncHistory]);

  const failedMessage: string | null =
    syncStatus === "error" && syncError
      ? syncError
      : latestRecord?.status === "error"
        ? (latestRecord.error ?? "Sync failed")
        : null;

  let state: ConnectionState = "connected";
  if (isSyncing) state = "syncing";
  else if (failedMessage) state = "failed";
  else if (syncHistory.length === 0 && !lastSyncAt) state = "not-connected";

  const info = failedMessage ? getSyncErrorInfo(failedMessage) : null;

  const cookieEmpty = cookie.trim() === "";

  // ---- handlers --------------------------------------------------------------

  const openSync = (): void => setSyncOpen(true);

  const handleTest = async (): Promise<void> => {
    if (cookieEmpty || isTesting) return;
    setIsTesting(true);
    setTestMessage(null);
    try {
      const value = cookie.trim();
      const result = await testConnectionAction({ cookie: value });
      if (result.success) {
        const text = `Connection works. DKB returned ${plural(result.accountCount, "account", "accounts")}.`;
        setTestMessage({ ok: true, text });
        toast.success("Connection verified", { description: text });
      } else {
        setTestMessage({ ok: false, text: result.error });
        toast.error("Connection test failed", { description: result.error });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Unexpected error";
      setTestMessage({ ok: false, text });
      toast.error("Test failed", { description: text });
    } finally {
      setCookie("");
      setIsTesting(false);
    }
  };

  // ---- render pieces ---------------------------------------------------------

  let badge: React.ReactNode;
  if (state === "connected")
    badge = (
      <Badge variant="positive" className="bk-conn-badge">
        <Check aria-hidden="true" />
        Connected
      </Badge>
    );
  else if (state === "syncing")
    badge = (
      <Badge variant="info" className="bk-conn-badge">
        <LoadingRing />
        Syncing
      </Badge>
    );
  else if (state === "failed")
    badge = (
      <Badge variant="negative" className="bk-conn-badge">
        <XCircle aria-hidden="true" />
        Sync failed
      </Badge>
    );
  else
    badge = (
      <Badge variant="neutral" className="bk-conn-badge">
        <CloudOff aria-hidden="true" />
        Not connected
      </Badge>
    );

  const lastSuccessText = lastSyncAt ? formatDateTime(lastSyncAt) : null;

  const facts =
    state === "failed" ? (
      <dl className="bk-conn-facts">
        <div>
          <dt className="bk-fact-k">Last attempt</dt>
          <dd className="bk-fact-v">
            {latestRecord
              ? formatDateTime(latestRecord.lastSyncAt)
              : "Just now"}
          </dd>
        </div>
        <div>
          <dt className="bk-fact-k">Last successful sync</dt>
          <dd className="bk-fact-v">{lastSuccessText ?? "Never"}</dd>
        </div>
      </dl>
    ) : state === "connected" ? (
      <dl className="bk-conn-facts">
        <div>
          <dt className="bk-fact-k">Last sync</dt>
          <dd className="bk-fact-v">
            {lastSuccessText ?? "Not synced yet"}
            {lastSyncAt ? (
              <>
                {" "}
                <span className="bk-fact-sub">
                  {formatDistanceToNow(lastSyncAt, { addSuffix: true })}
                </span>
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="bk-fact-k">Result</dt>
          <dd className="bk-fact-v">
            {lastSuccess
              ? `${plural(lastSuccess.accountsSynced, "account", "accounts")}, ${plural(lastSuccess.newTransactions, "new transaction", "new transactions")}`
              : "None yet"}
          </dd>
        </div>
      </dl>
    ) : null;

  const historyLink = (
    <Link href="/sync-history" className="bk-link">
      View sync history
    </Link>
  );

  const syncNowButton = (
    <Button
      type="button"
      size="sm"
      onClick={openSync}
      disabled={isSyncing || isDemoMode}
      title={isDemoMode ? "Syncing is paused while demo data is on" : undefined}
    >
      {isSyncing ? <LoadingRing /> : <RefreshCw aria-hidden="true" />}
      {isSyncing ? "Syncing…" : "Sync now"}
    </Button>
  );

  const callout =
    state === "failed" && info && failedMessage ? (
      <Callout
        title={info.title}
        description={
          <>
            {info.description} {info.fix}
            {lastSuccessText
              ? ` Your data from the last successful sync on ${lastSuccessText} is still shown.`
              : ""}
          </>
        }
        technicalDetails={failedMessage}
        detailsOpen
        actions={
          info.kind === "demo" ? (
            <Button asChild size="sm">
              <a href="#preferences">Open Preferences</a>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={openSync}
              disabled={isDemoMode}
            >
              <RefreshCw aria-hidden="true" />
              Sync again
            </Button>
          )
        }
      />
    ) : null;

  return (
    <SettingsPanel aria-label="Bank connection">
      <div className="bk-set-row bk-set-row--stack">
        <div className="bk-conn">
          <div className="bk-conn-head">
            <div className="bk-account-icon">
              <Landmark aria-hidden="true" />
            </div>
            <div className="bk-conn-id">
              <div className="bk-conn-name">DKB</div>
              <div className="bk-conn-sub">
                {state === "not-connected"
                  ? "Paste a session cookie when you sync."
                  : "Deutsche Kreditbank"}
              </div>
            </div>
            <span aria-live="polite" className="bk-conn-badge">
              {badge}
            </span>
          </div>

          {state === "syncing" ? (
            <div className="bk-conn-progress" role="status">
              <p className="bk-conn-progress-text">
                Fetching accounts and transactions from DKB…
              </p>
            </div>
          ) : null}

          {callout}
          {facts}

          <div className="bk-conn-actions">
            {state !== "failed" ? syncNowButton : null}
            {historyLink}
          </div>
        </div>
      </div>

      <SettingsRow
        stack
        htmlFor="dkb-cookie"
        label="Test connection"
        description="Syncing asks for a session cookie each time. To check that a cookie works first, paste it here. It is only used for the test and cleared right after."
      >
        <div className="bk-field">
          <div className="bk-input-wrap">
            <Textarea
              id="dkb-cookie"
              rows={3}
              className="bk-cookie"
              placeholder="Paste your DKB session cookie"
              value={cookie}
              disabled={isTesting}
              onChange={(e) => {
                setCookie(e.target.value);
                setTestMessage(null);
              }}
              style={
                revealed
                  ? undefined
                  : ({ WebkitTextSecurity: "disc" } as React.CSSProperties)
              }
              autoComplete="off"
              spellCheck={false}
              data-1p-ignore
              data-lpignore="true"
              aria-describedby="dkb-cookie-help"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={revealed ? "Hide cookie" : "Show cookie"}
              aria-pressed={revealed}
              onClick={() => setRevealed((v) => !v)}
            >
              {revealed ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </Button>
          </div>
          <p id="dkb-cookie-help" className="bk-field-help">
            The cookie is never saved.
          </p>
          <p
            role="status"
            className={
              testMessage && !testMessage.ok
                ? "bk-field-error"
                : "bk-field-help"
            }
          >
            {testMessage?.text ?? ""}
          </p>
        </div>

        <CookieHelp />

        <div className="bk-set-actions bk-set-actions--end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleTest()}
            disabled={cookieEmpty || isTesting}
          >
            {isTesting ? "Testing…" : "Test connection"}
          </Button>
        </div>
      </SettingsRow>

      <SettingsNote>
        Your session cookie is entered when you sync and never stored. BanKing
        sends it to DKB and nowhere else.
      </SettingsNote>
      <SyncDialog open={syncOpen} onOpenChange={setSyncOpen} />
    </SettingsPanel>
  );
}
