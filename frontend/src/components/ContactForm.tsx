"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TurnstileWidget } from "@/components/TurnstileWidget";

type Field = "name" | "email" | "message" | "consent" | "turnstile";
type Errors = Partial<Record<Field, string>>;
type Status = "idle" | "sending" | "sent" | "failed";

// Herkese açık site anahtarı. Boşsa (yerel geliştirme) widget gösterilmez.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const LIMITS = { name: 100, email: 254, message: 5000, minMessage: 10 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MESSAGES: Record<Field, string> = {
  name: "Please enter your name.",
  email: "Please enter a valid email address.",
  message: `Your message should be at least ${LIMITS.minMessage} characters.`,
  consent: "Please confirm that you have read the privacy notice.",
  turnstile: "Please complete the verification. If it does not appear, disable content blockers for this page and try again.",
};

const FAILURE_TEXT: Record<number, string> = {
  429: "Too many messages in a short time. Please wait a while and try again.",
};
const GENERIC_FAILURE = "Your message could not be sent. Please try again in a moment.";
const VERIFICATION_FAILURE = "The verification could not be confirmed. Please complete it again and resend.";

const INPUT =
  "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 aria-[invalid=true]:border-red-500";

function validate(values: { name: string; email: string; message: string; consent: boolean }): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) {
    errors.name = MESSAGES.name;
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = MESSAGES.email;
  }
  if (values.message.trim().length < LIMITS.minMessage) {
    errors.message = MESSAGES.message;
  }
  if (!values.consent) {
    errors.consent = MESSAGES.consent;
  }
  return errors;
}

function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
      {text}
    </p>
  ) : null;
}

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState(GENERIC_FAILURE);

  function handleToken(value: string | null) {
    setToken(value);
    if (value) {
      setErrors((current) => ({ ...current, turnstile: undefined }));
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") {
      return;
    }
    const found = validate({ name, email, message, consent });
    if (SITE_KEY && !token) {
      found.turnstile = MESSAGES.turnstile;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus("idle");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/public/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "X-Turnstile-Token": token } : {}),
        },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      if (response.status === 201) {
        setName("");
        setEmail("");
        setMessage("");
        setConsent(false);
        setStatus("sent");
        return;
      }
      if (response.status === 400) {
        const body = (await response.json().catch(() => null)) as {
          detail?: string;
          errors?: Record<string, string>;
        } | null;
        // Sunucu hangi alanın hatalı olduğunu söyler. Metni değil, yalnızca alan adını kullanırız.
        const serverErrors: Errors = {};
        for (const key of Object.keys(body?.errors ?? {})) {
          if (key === "name" || key === "email" || key === "message") {
            serverErrors[key] = MESSAGES[key];
          }
        }
        if (Object.keys(serverErrors).length > 0) {
          setErrors(serverErrors);
          setStatus("idle");
          return;
        }
        if (body?.detail === "Bot verification failed") {
          setFailure(VERIFICATION_FAILURE);
          setStatus("failed");
          return;
        }
      }
      setFailure(FAILURE_TEXT[response.status] ?? GENERIC_FAILURE);
      setStatus("failed");
    } catch {
      setFailure(GENERIC_FAILURE);
      setStatus("failed");
    } finally {
      // Token'lar tek kullanımlıktır: sonuç ne olursa olsun yenisi istenir.
      setToken(null);
      setResetKey((key) => key + 1);
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-lg border border-border bg-surface p-6">
        <p className="font-medium">Thank you, your message has been sent.</p>
        <p className="mt-1 text-muted">I will get back to you at the email address you provided.</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="name" className="font-medium">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={INPUT}
        />
        <FieldError id="name-error" text={errors.name} />
      </div>

      <div>
        <label htmlFor="email" className="font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={LIMITS.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={INPUT}
        />
        <FieldError id="email-error" text={errors.email} />
      </div>

      <div>
        <label htmlFor="message" className="font-medium">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          maxLength={LIMITS.message}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "message-error" : undefined}
          className={INPUT}
        />
        <FieldError id="message-error" text={errors.message} />
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-1 h-4 w-4"
          />
          <span>
            I have read the{" "}
            <Link href="/privacy" target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
              privacy notice
            </Link>{" "}
            and agree that my details are used to reply to my message.
          </span>
        </label>
        <FieldError id="consent-error" text={errors.consent} />
      </div>

      {SITE_KEY && (
        <div>
          <TurnstileWidget siteKey={SITE_KEY} resetKey={resetKey} onToken={handleToken} />
          <FieldError id="turnstile-error" text={errors.turnstile} />
        </div>
      )}

      {status === "failed" && (
        <p role="alert" className="rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {failure}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
