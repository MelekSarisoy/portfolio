"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-3 text-muted">The page could not be loaded. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent"
      >
        Try again
      </button>
    </div>
  );
}
