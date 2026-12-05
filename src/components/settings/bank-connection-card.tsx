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

import {
  getCredentialStatusAction,
  saveCredentialAction,
  testConnectionAction,
} from "@/actions/credentials.actions";
import { Callout } from "@/components/shared/callout";
import { Disclosure } from "@/components/shared/disclosure";
import { LoadingRing } from "@/components/shared/loading-ring";
import {
  SettingsNote,
  SettingsPanel,
  SettingsRow,
} from "@/components/shared/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useDemoMode } from "@/contexts/demo-context";
import { useSync } from "@/contexts/sync-context";
import { getSyncErrorInfo } from "@/lib/banking/sync-error-map";
import type { SyncMetadata } from "@/lib/banking/types";
import { formatDate } from "@/lib/format";

type ConnectionState = "not-connected" | "connected" | "syncing" | "failed";

interface CookieStatus {
  readonly configured: boolean;
  readonly savedAt: string | null;
  readonly last4: string | null;
}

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

const STEPS = [
  {
    title: "Log in to DKB.",
    body: "Open banking.dkb.de in Chrome, Firefox or Edge and log in as usual.",
  },
  {
    title: "Open the developer tools.",
    body: (
      <>
        Press <kbd className="bk-kbd">F12</kbd> (or right-click and choose
        Inspect), then open the Network tab.
      </>
    ),
  },
  {
    title: "Load a page in DKB.",
    body: "Open your account overview so requests appear in the list.",
  },
  {
    title: "Copy the cookie.",
    body: "Select a request such as “accounts”, find Request Headers, and copy the whole value after “Cookie:”.",
  },
  {
    title: "Paste it here",
    body: "and choose Save cookie.",
  },
] as const;

/**
 * Settings > Bank connection (spec 7.35, 9.6): connection status block with
 * its four states, the write-only cookie field, the how-to disclosure and the
 * privacy note. A failed sync shows a negative callout with the fix first.
 */
export function BankConnectionCard(): React.JSX.Element {
  const { isSyncing, syncStatus, syncError, lastSyncAt, syncHistory } =
    useSync();
  const { triggerManualSync, refreshSyncStatus } = useSync();
  const { isDemoMode } = useDemoMode();

  const [cookieStatus, setCookieStatus] = React.useState<CookieStatus | null>(
    null
  );
  const [cookie, setCookie] = React.useState("");
  const [revealed, setRevealed] = React.useState(true);
  const [touched, setTouched] = React.useState(false);
  const [testMessage, setTestMessage] = React.useState<TestMessage | null>(
    null
  );
  const [isTesting, setIsTesting] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const cookieRef = React.useRef<HTMLTextAreaElement>(null);

  const loadStatus = React.useCallback(async (): Promise<void> => {
    try {
      const result = await getCredentialStatusAction();
      setCookieStatus(result.dkb);
    } catch {
      setCookieStatus({ configured: false, savedAt: null, last4: null });
    }
  }, []);

  React.useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  // ---- derived state -------------------------------------------------------

  const configured = cookieStatus?.configured ?? false;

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
  if (!configured) state = "not-connected";
  else if (isSyncing) state = "syncing";
  else if (failedMessage) state = "failed";

  const info = failedMessage ? getSyncErrorInfo(failedMessage) : null;

  const cookieEmpty = cookie.trim() === "";
  const busy = isTesting || isSaving;
  const showCookieError = touched && cookieEmpty && state === "not-connected";

  // ---- handlers --------------------------------------------------------------

  const focusCookie = (): void => {
    const el = cookieRef.current;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.focus();
  };

  const handleSync = async (): Promise<void> => {
    if (isSyncing || isDemoMode) return;
    await triggerManualSync();
  };

  const handleTest = async (): Promise<void> => {
    if (cookieEmpty || busy) return;
    setIsTesting(true);
    setTestMessage(null);
    try {
      const result = await testConnectionAction({ cookie: cookie.trim() });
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
      setIsTesting(false);
    }
  };

  const handleSave = async (): Promise<void> => {
    setTouched(true);
    if (cookieEmpty || busy) return;
    setIsSaving(true);
    setTestMessage(null);
    try {
      const result = await saveCredentialAction({
        institution: "dkb",
        cookie: cookie.trim(),
      });
      if (result.success) {
        setCookie("");
        setTouched(false);
        toast.success("Session cookie saved", {
          description: "You can now sync your accounts.",
        });
        await loadStatus();
        await refreshSyncStatus();
      } else {
        setTestMessage({ ok: false, text: result.error ?? "Save failed" });
        toast.error("Save failed", { description: result.error });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Unexpected error";
      setTestMessage({ ok: false, text });
      toast.error("Save failed", { description: text });
    } finally {
      setIsSaving(false);
    }
  };

  // ---- render pieces ---------------------------------------------------------

  let badge: React.ReactNode = null;
  if (cookieStatus) {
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
  }

  const lastSuccessText = lastSyncAt ? formatDateTime(lastSyncAt) : null;

  const cookieFact = ((): string => {
    if (!cookieStatus?.configured) return "";
    const parts: string[] = [];
    if (cookieStatus.savedAt)
      parts.push(`Saved ${formatDate(cookieStatus.savedAt)}`);
    else parts.push("Saved");
    return parts.join(" ");
  })();
  const cookieTail = cookieStatus?.last4
    ? `ends in …${cookieStatus.last4}`
    : null;

  const cookieFactNode = (
    <>
      {cookieFact}
      {cookieTail ? (
        <>
          , <span className="bk-nowrap">{cookieTail}</span>
        </>
      ) : null}
    </>
  );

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
        <div>
          <dt className="bk-fact-k">Session cookie</dt>
          <dd className="bk-fact-v">{cookieFactNode}</dd>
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
        <div>
          <dt className="bk-fact-k">Session cookie</dt>
          <dd className="bk-fact-v">{cookieFactNode}</dd>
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
      onClick={() => void handleSync()}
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
            {info.description} {info.fix.replace(/ in Settings\.$/, " below.")}
            {lastSuccessText
              ? ` Your data from the last successful sync on ${lastSuccessText} is still shown.`
              : ""}
          </>
        }
        technicalDetails={failedMessage}
        detailsOpen
        actions={
          info.fixInSettings ? (
            <Button type="button" size="sm" onClick={focusCookie}>
              Paste new cookie
            </Button>
          ) : info.kind === "demo" ? (
            <Button asChild size="sm">
              <a href="#preferences">Open Preferences</a>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSync()}
              disabled={isDemoMode}
            >
              <RefreshCw aria-hidden="true" />
              Retry sync
            </Button>
          )
        }
        onRetry={info.fixInSettings ? () => void handleSync() : undefined}
        retryLabel="Retry sync"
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
                {cookieStatus && !configured
                  ? "Paste a session cookie to connect."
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

          {state !== "not-connected" && cookieStatus ? (
            <div className="bk-conn-actions">
              {state === "connected" ? syncNowButton : null}
              {state === "syncing" ? syncNowButton : null}
              {historyLink}
            </div>
          ) : null}
        </div>
      </div>

      <SettingsRow
        stack
        htmlFor="dkb-cookie"
        label={configured ? "Replace session cookie" : "Session cookie"}
        description={
          configured
            ? "A cookie usually stays valid for a few hours. When a sync fails with “Session expired”, paste a fresh one here."
            : undefined
        }
      >
        <div className="bk-field">
          <div className="bk-input-wrap">
            <Textarea
              ref={cookieRef}
              id="dkb-cookie"
              rows={3}
              className="bk-cookie"
              placeholder="Paste your DKB session cookie"
              value={cookie}
              onChange={(e) => {
                setCookie(e.target.value);
                setTestMessage(null);
                if (e.target.value.trim()) setTouched(false);
              }}
              onBlur={() => setTouched(true)}
              style={
                revealed
                  ? undefined
                  : ({ WebkitTextSecurity: "disc" } as React.CSSProperties)
              }
              autoComplete="off"
              spellCheck={false}
              data-1p-ignore
              data-lpignore="true"
              aria-required={!configured ? true : undefined}
              aria-invalid={showCookieError ? true : undefined}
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
          {showCookieError ? (
            <p id="dkb-cookie-help" className="bk-field-error">
              Paste a session cookie to connect.
            </p>
          ) : (
            <p id="dkb-cookie-help" className="bk-field-help">
              {configured
                ? "Write-only: this field stays empty even when a cookie is saved. The saved cookie is never shown again."
                : "The saved cookie is never shown again."}
            </p>
          )}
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

        <Disclosure summary="How do I get my session cookie?">
          <ol className="bk-ol">
            {STEPS.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong> {step.body}
              </li>
            ))}
          </ol>
          <p className="bk-ol-foot">
            A cookie usually stays valid for a few hours. When it expires,
            repeat these steps.
          </p>
        </Disclosure>

        <div className="bk-set-actions bk-set-actions--end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleTest()}
            disabled={cookieEmpty || busy}
          >
            {isTesting ? "Testing…" : "Test connection"}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleSave()}
            disabled={cookieEmpty || busy}
          >
            {isSaving ? "Saving…" : "Save cookie"}
          </Button>
        </div>
      </SettingsRow>

      <SettingsNote>
        Stored on this computer only. BanKing sends it to DKB and nowhere else.
      </SettingsNote>
    </SettingsPanel>
  );
}
