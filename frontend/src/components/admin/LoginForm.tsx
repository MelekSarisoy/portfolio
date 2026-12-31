"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminLogin } from "@/lib/admin-api";
import { AdminApiError, loginFailureMessage } from "@/lib/admin-http";
import { normalizeLoginCode } from "@/lib/admin-login-code";

const INPUT = "mt-1 w-full rounded-md border border-border bg-background px-3 py-2";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) {
      return;
    }
    setError(null);
    const normalized = normalizeLoginCode(code);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (normalized.error) {
      setError(normalized.error);
      return;
    }

    setSending(true);
    try {
      await adminLogin(email.trim(), password, normalized.code);
      router.replace("/admin");
    } catch (failure) {
      setPassword("");
      setCode("");
      // Durum kodu yoksa (ağ hatası) sunucuya hiç ulaşılamamıştır.
      setError(loginFailureMessage(failure instanceof AdminApiError ? failure.status : null));
      setSending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="email" className="font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={INPUT}
        />
      </div>
      <div>
        <label htmlFor="password" className="font-medium">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          maxLength={200}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={INPUT}
        />
      </div>
      <div>
        <label htmlFor="code" className="font-medium">
          Authenticator or recovery code
        </label>
        <input
          id="code"
          type="text"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={24}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className={INPUT}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="w-full rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
      >
        {sending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
