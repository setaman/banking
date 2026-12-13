"use client";

import * as React from "react";
import { CircleCheck, CircleX, ExternalLink, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Callout } from "@/components/shared/callout";
import { FormField } from "@/components/shared/form-field";
import { LoadingRing } from "@/components/shared/loading-ring";
import {
  cancelClaudeCodeLogin,
  getClaudeCodeStatus,
  startClaudeCodeLogin,
  submitClaudeCodeLoginCode,
} from "@/actions/ai.actions";
import type {
  ClaudeCodeLoginStart,
  ClaudeCodeStatus as ClaudeCodeStatusData,
} from "@/lib/ai/claude-code/cli";

// ---------------------------------------------------------------------------
// Claude Code connection status (settings > AI). Shows whether the `claude`
// program is installed and signed in, and runs the browser sign-in: the user
// opens the link, signs in, and pastes the code shown there. The code is sent
// straight to the server action and never stored or displayed again.
// ---------------------------------------------------------------------------

/** Seconds to wait for the sign-in link before offering cancel/retry. */
const URL_WAIT_SECONDS = 15;

interface ClaudeCodeStatusProps {
  /** Optional "Path to claude" override from the form. */
  executablePath?: string;
}

export function ClaudeCodeStatus({
  executablePath,
}: ClaudeCodeStatusProps): React.JSX.Element {
  const path = executablePath?.trim() || undefined;

  const [status, setStatus] = React.useState<ClaudeCodeStatusData | null>(null);
  const [checking, setChecking] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [login, setLogin] = React.useState<ClaudeCodeLoginStart | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [slow, setSlow] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const loginIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    loginIdRef.current = login?.loginId ?? null;
  }, [login]);

  // This component is mounted per executable path (the parent keys it by
  // path), so everything below belongs to one path. `activeRef` is false once
  // it is unmounted (form closed or path changed); results that arrive after
  // that are dropped, and a sign-in they started is cancelled on the server.
  const activeRef = React.useRef(true);
  React.useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (loginIdRef.current) void cancelClaudeCodeLogin(loginIdRef.current);
    };
  }, []);

  const check = React.useCallback(async (): Promise<void> => {
    setChecking(true);
    setError(null);
    try {
      const result = await getClaudeCodeStatus(path);
      if (!activeRef.current) return;
      if (result.success) setStatus(result.data);
      else setError(result.error);
    } catch {
      if (activeRef.current) setError("Could not check Claude Code.");
    } finally {
      if (activeRef.current) setChecking(false);
    }
  }, [path]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await getClaudeCodeStatus(path);
        if (cancelled) return;
        if (result.success) {
          setStatus(result.data);
          setError(null);
        } else {
          setError(result.error);
        }
      } catch {
        if (!cancelled) setError("Could not check Claude Code.");
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [path]);

  // After a while without a link, offer cancel/retry.
  React.useEffect(() => {
    if (!login || login.url) return;
    const timer = setTimeout(() => setSlow(true), URL_WAIT_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [login]);

  const endLogin = (): void => {
    setLogin(null);
    setSlow(false);
    setCode("");
  };

  const handleStart = async (): Promise<void> => {
    if (starting) return;
    setStarting(true);
    setError(null);
    setSlow(false);
    try {
      const result = await startClaudeCodeLogin(path);
      if (!activeRef.current) {
        // Closed (or path changed) while starting: nobody owns this sign-in.
        if (result.success) {
          void cancelClaudeCodeLogin(result.data.loginId).catch(
            () => undefined
          );
        }
        return;
      }
      if (result.success) {
        setLogin(result.data);
        setCode("");
      } else {
        setError(result.error);
      }
    } catch {
      if (activeRef.current) setError("Could not start the sign-in.");
    } finally {
      if (activeRef.current) setStarting(false);
    }
  };

  const handleCancel = async (): Promise<void> => {
    const id = login?.loginId;
    endLogin();
    if (id) await cancelClaudeCodeLogin(id).catch(() => undefined);
  };

  const handleSubmit = async (): Promise<void> => {
    if (!login || submitting || code.trim() === "") return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitClaudeCodeLoginCode(
        login.loginId,
        code.trim()
      );
      if (!activeRef.current) return;
      if (result.success) {
        setStatus(result.data);
        // One attempt per login: the process is finished either way.
        endLogin();
        if (!result.data.loggedIn) {
          setError("Sign-in did not complete. Try again.");
        }
      } else {
        setError(result.error);
        // A code rejected before it reached the CLI (e.g. it has a space)
        // leaves the login waiting: keep the input so it can be corrected.
        if (!result.retryable) endLogin();
      }
    } catch {
      if (!activeRef.current) return;
      setError("Could not submit the code.");
      endLogin();
    } finally {
      if (activeRef.current) setSubmitting(false);
    }
  };

  const installed = status?.installed === true;
  const loggedIn = status?.loggedIn === true;

  return (
    <div className="bk-cc">
      <div className="bk-cc-rows" aria-live="polite">
        {checking && !status ? (
          <p className="bk-cc-row">
            <LoadingRing />
            Checking Claude Code
          </p>
        ) : status ? (
          <>
            <StatusRow
              ok={installed}
              text={
                installed
                  ? `Installed${status.version ? `, version ${status.version}` : ""}`
                  : "Not installed"
              }
            />
            {installed ? (
              <StatusRow
                ok={loggedIn}
                text={loggedIn ? "Signed in" : "Not signed in"}
              />
            ) : null}
          </>
        ) : null}
      </div>

      {status && !installed ? (
        <p className="bk-field-help">
          Install Claude Code on this computer (see claude.com/claude-code),
          then choose Check again. If it is installed in an unusual place, set
          its location under Advanced.
        </p>
      ) : null}

      {error ? (
        <Callout
          tone="negative"
          title={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {login ? (
        <div className="bk-cc-login">
          {login.url ? (
            <>
              <p className="bk-field-help">
                1. Open the sign-in page and sign in to your Claude account.
              </p>
              <a
                className="bk-cc-link"
                href={login.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                Open sign-in page
                <ExternalLink aria-hidden="true" />
              </a>
              <FormField
                label="Code from the sign-in page"
                help="2. Paste the code shown there."
              >
                {(control) => (
                  <Input
                    {...control}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleSubmit();
                      }
                    }}
                    autoComplete="off"
                    spellCheck={false}
                    data-1p-ignore
                    data-lpignore="true"
                    disabled={submitting}
                  />
                )}
              </FormField>
            </>
          ) : (
            <p className="bk-cc-row">
              <LoadingRing />
              {slow
                ? "The sign-in link is taking longer than expected."
                : "Getting the sign-in link"}
            </p>
          )}
          <div className="bk-cc-actions">
            {login.url ? (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleSubmit()}
                disabled={submitting || code.trim() === ""}
              >
                {submitting ? <LoadingRing /> : null}
                {submitting ? "Submitting" : "Submit"}
              </Button>
            ) : null}
            {slow && !login.url ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  void handleCancel().then(handleStart);
                }}
              >
                Retry
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleCancel()}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="bk-cc-actions">
          {status && installed && !loggedIn ? (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleStart()}
              disabled={starting}
            >
              {starting ? <LoadingRing /> : null}
              Sign in
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void check()}
            disabled={checking}
          >
            {checking ? <LoadingRing /> : <RefreshCw aria-hidden="true" />}
            Check again
          </Button>
        </div>
      )}

      {status && installed && !loggedIn ? (
        <p className="bk-field-help">
          Or run <code>claude auth login</code> in a terminal, then choose Check
          again.
        </p>
      ) : null}
    </div>
  );
}

function StatusRow({
  ok,
  text,
}: {
  ok: boolean;
  text: string;
}): React.JSX.Element {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <p className={ok ? "bk-cc-row bk-cc-row--ok" : "bk-cc-row bk-cc-row--bad"}>
      <Icon aria-hidden="true" />
      {text}
    </p>
  );
}
