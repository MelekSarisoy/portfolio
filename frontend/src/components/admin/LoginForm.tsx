"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminLogin } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";

const INPUT = "mt-1 w-full rounded-md border border-border bg-background px-3 py-2";
const CODE_PATTERN = /^\d{6}$/;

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
    const cleanCode = code.replace(/\s/g, "");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (cleanCode && !CODE_PATTERN.test(cleanCode)) {
      setError("The authenticator code has 6 digits.");
      return;
    }

    setSending(true);
    try {
      await adminLogin(email.trim(), password, cleanCode);
      router.replace("/admin");
    } catch (failure) {
      setPassword("");
      setCode("");
      if (failure instanceof AdminApiError && failure.status === 429) {
        setError("Too many attempts. Please wait a while and try again.");
      } else if (failure instanceof AdminApiError && failure.status === 401) {
        // Hangisinin yanlış olduğu bilerek söylenmez.
        setError("Sign-in failed. Check your details. A code can only be used once: if you just used it, wait for the next one.");
      } else {
        setError("Sign-in is unavailable right now. Please try again in a moment.");
      }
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
          Authenticator code
        </label>
        <input
          id="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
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
