import type { ReactNode } from "react";

export const INPUT = "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 aria-[invalid=true]:border-red-500";
export const BUTTON = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-60";

export function ariaFor(id: string, error: string | undefined, hasHint: boolean) {
  const described = [hasHint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return { "aria-invalid": error ? true : undefined, "aria-describedby": described || undefined } as const;
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
