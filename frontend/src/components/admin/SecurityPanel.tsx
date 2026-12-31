"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAdminSession } from "@/components/admin/AdminSession";
import { BUTTON, INPUT } from "@/components/admin/FormField";
import { adminRequest } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";
import {
  formatSecret,
  lowCodesWarning,
  otpauthUri,
  recoveryCodesText,
  recoveryGenerateError,
  twoFactorEnableError,
} from "@/lib/admin-security";

type Status = { twoFactorEnabled: boolean; remaining: number };
type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; status: Status };

const CARD = "mt-6 rounded-lg border border-border bg-surface p-5";

function statusOf(error: unknown): number | null {
  return error instanceof AdminApiError ? error.status : null;
}

function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SecurityPanel() {
  const session = useAdminSession();
  const [tick, setTick] = useState(0);
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  const [secret, setSecret] = useState<string | null>(null);
  const [enableCode, setEnableCode] = useState("");
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);

  const [password, setPassword] = useState("");
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [fresh, setFresh] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminRequest<Status>("/auth/recovery-codes")
      .then((status) => {
        if (!cancelled) {
          setLoad({ kind: "ready", status });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoad({ kind: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  // Kodlar yalnızca bir kez gösterilir: kaydetmeden sayfadan ayrılmaya çalışırsan tarayıcı sorar.
  useEffect(() => {
    if (fresh === null || saved) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [fresh, saved]);

  async function startSetup() {
    if (setupBusy) {
      return;
    }
    setSetupBusy(true);
    setSetupError(null);
    try {
      const result = await adminRequest<{ secret?: unknown }>("/auth/2fa/setup", { method: "POST" });
      if (typeof result.secret === "string" && result.secret) {
        setSecret(result.secret);
      } else {
        setSetupError("The server sent an unexpected answer. Please try again.");
      }
    } catch (error) {
      setSetupError(twoFactorEnableError(statusOf(error)));
    } finally {
      setSetupBusy(false);
    }
  }

  async function enable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = enableCode.replace(/\s/g, "");
    if (setupBusy) {
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setSetupError("Enter the 6-digit code shown in your authenticator app.");
      return;
    }
    setSetupBusy(true);
    setSetupError(null);
    try {
      await adminRequest("/auth/2fa/enable", { method: "POST", json: { code } });
      setSecret(null);
      setEnableCode("");
      setNote("Two-factor sign-in is on. Now generate your recovery codes below.");
      setTick((value) => value + 1);
    } catch (error) {
      setSetupError(twoFactorEnableError(statusOf(error)));
    } finally {
      setSetupBusy(false);
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (generating) {
      return;
    }
    if (!password) {
      setGenerateError("Enter your password to confirm it is you.");
      return;
    }
    setGenerating(true);
    setGenerateError(null);
    setNote(null);
    try {
      const result = await adminRequest<{ codes: string[] }>("/auth/recovery-codes", {
        method: "POST",
        json: { password },
      });
      setFresh(result.codes);
      setSaved(false);
      setPassword("");
      setTick((value) => value + 1);
    } catch (error) {
      setPassword("");
      setGenerateError(recoveryGenerateError(statusOf(error)));
    } finally {
      setGenerating(false);
    }
  }

  async function copyCodes(codes: string[]) {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setNote("Copied to the clipboard.");
    } catch {
      setNote("Your browser did not allow copying. Select the codes and copy them yourself, or use Download.");
    }
  }

  if (load.kind === "loading") {
    return (
      <p role="status" className="text-muted">
        Loading…
      </p>
    );
  }
  if (load.kind === "error") {
    return (
      <div role="alert" className="rounded-md border border-red-500 p-4">
        <p className="font-medium">The security settings could not be loaded.</p>
        <button
          type="button"
          onClick={() => {
            setLoad({ kind: "loading" });
            setTick((value) => value + 1);
          }}
          className={`${BUTTON} mt-3`}
        >
          Try again
        </button>
      </div>
    );
  }

  const { twoFactorEnabled, remaining } = load.status;
  const warning = twoFactorEnabled && fresh === null ? lowCodesWarning(remaining) : null;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Security</h1>
      <div aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
        {note}
      </div>

      <section aria-labelledby="two-factor-heading" className={CARD}>
        <h2 id="two-factor-heading" className="flex items-center gap-3 font-semibold">
          Two-factor sign-in
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-normal ${
              twoFactorEnabled ? "border-green-600 text-green-700 dark:text-green-400" : "border-amber-500"
            }`}
          >
            {twoFactorEnabled ? "On" : "Off"}
          </span>
        </h2>

        {twoFactorEnabled ? (
          <p className="mt-2 text-sm text-muted">
            Signing in needs your password and a 6-digit code from your authenticator app (or a recovery code).
          </p>
        ) : secret === null ? (
          <>
            <p className="mt-2 text-sm text-muted">
              Turn this on before the site goes live. You will add a key to an authenticator app on your phone (Google
              Authenticator, Microsoft Authenticator, Aegis and others work).
            </p>
            <button type="button" disabled={setupBusy} onClick={() => void startSetup()} className={`${BUTTON} mt-4`}>
              {setupBusy ? "Working…" : "Set up two-factor sign-in"}
            </button>
          </>
        ) : (
          <form onSubmit={enable} noValidate className="mt-3 space-y-4">
            <div>
              <p className="font-medium">1. Add this key to your authenticator app</p>
              <p className="text-sm text-muted">Choose &quot;enter a setup key&quot; (time-based), then type:</p>
              <p className="mt-2 break-all rounded-md border border-border bg-background px-3 py-2 font-mono text-sm">
                {formatSecret(secret)}
              </p>
              <a href={otpauthUri(session.email, secret)} className="mt-2 inline-block text-sm text-accent hover:underline">
                On the phone that has the app? Open it directly
              </a>
            </div>
            <div>
              <label htmlFor="enable-code" className="font-medium">
                2. Enter the 6-digit code it shows
              </label>
              <input
                id="enable-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                value={enableCode}
                onChange={(e) => setEnableCode(e.target.value)}
                className={`${INPUT} max-w-48`}
              />
            </div>
            <button
              type="submit"
              disabled={setupBusy}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
            >
              {setupBusy ? "Working…" : "Turn on"}
            </button>
          </form>
        )}
        {setupError && (
          <p role="alert" className="mt-3 rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
            {setupError}
          </p>
        )}
      </section>

      {twoFactorEnabled && (
        <section aria-labelledby="recovery-heading" className={CARD}>
          <h2 id="recovery-heading" className="font-semibold">
            Recovery codes
          </h2>
          <p className="mt-2 text-sm text-muted">
            If you lose your phone, one of these codes signs you in instead of the 6-digit code. Each code works once.
          </p>
          <p className="mt-2 text-sm">
            <span className="font-medium">{remaining}</span> unused code{remaining === 1 ? "" : "s"} left.
          </p>
          {warning && (
            <p role="alert" className="mt-3 rounded-md border border-amber-500 p-3 text-sm">
              {warning}
            </p>
          )}

          {fresh === null ? (
            <form onSubmit={generate} noValidate className="mt-4 space-y-3">
              <div>
                <label htmlFor="confirm-password" className="font-medium">
                  Your password
                </label>
                <p className="text-xs text-muted">
                  Generating new codes makes all earlier codes stop working. We ask for your password to confirm it is you.
                </p>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="current-password"
                  maxLength={200}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${INPUT} max-w-sm`}
                />
              </div>
              <button
                type="submit"
                disabled={generating}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
              >
                {generating ? "Generating…" : remaining > 0 ? "Generate new codes" : "Generate recovery codes"}
              </button>
              {generateError && (
                <p role="alert" className="rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
                  {generateError}
                </p>
              )}
            </form>
          ) : (
            <div className="mt-4 rounded-md border border-amber-500 p-4">
              <p className="font-medium">Your new recovery codes</p>
              <p className="mt-1 text-sm text-muted">
                They are shown only now, and earlier codes no longer work. Store them in a password manager.
              </p>
              <ol className="mt-3 grid gap-2 font-mono text-sm sm:grid-cols-2">
                {fresh.map((code, index) => (
                  <li key={code}>
                    {String(index + 1).padStart(2, "0")} &nbsp;{code}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => void copyCodes(fresh)} className={BUTTON}>
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => downloadText(recoveryCodesText(fresh), "portfolio-recovery-codes.txt")}
                  className={BUTTON}
                >
                  Download
                </button>
              </div>
              <label className="mt-4 flex items-start gap-3 text-sm">
                <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-1 h-4 w-4" />
                <span>I have stored these codes in a safe place.</span>
              </label>
              <button
                type="button"
                disabled={!saved}
                onClick={() => {
                  setFresh(null);
                  setSaved(false);
                  setNote("Recovery codes saved.");
                }}
                className={`${BUTTON} mt-3`}
              >
                Done
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
