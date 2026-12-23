"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BUTTON } from "@/components/admin/FormField";
import { adminRequest } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/admin-format";
import { AdminApiError } from "@/lib/admin-http";
import { cvUploadError, formatBytes, validateCvFile } from "@/lib/admin-media";
import type { AdminMedia, PageResponse } from "@/lib/admin-types";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: AdminMedia[]; total: number };

export function CvManager() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [tick, setTick] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminRequest<PageResponse<AdminMedia>>("/media?kind=CV&page=0&size=50")
      .then((page) => {
        if (!cancelled) {
          setState({ kind: "ready", items: page.items, total: page.totalElements });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ kind: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  async function onUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setNotice(null);
    setActionError(null);
    if (!file) {
      setUploadError("Choose a PDF file first.");
      return;
    }
    const problem = validateCvFile({ name: file.name, size: file.size });
    if (problem) {
      setUploadError(problem);
      return;
    }
    setUploadError(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await adminRequest<AdminMedia>("/media/cv", { method: "POST", form });
      setFile(null);
      setInputKey((value) => value + 1);
      setNotice("Uploaded. This CV is now the one visitors see.");
    } catch (error) {
      setUploadError(cvUploadError(error instanceof AdminApiError ? error.status : null));
    } finally {
      setBusy(false);
      setTick((value) => value + 1);
    }
  }

  async function act(action: () => Promise<unknown>, success: string) {
    if (busy) {
      return;
    }
    setNotice(null);
    setActionError(null);
    setBusy(true);
    try {
      await action();
      setNotice(success);
    } catch (error) {
      setActionError(
        error instanceof AdminApiError && error.status === 404
          ? "That file no longer exists."
          : "The action could not be completed. Please try again.",
      );
    } finally {
      setBusy(false);
      setConfirmDeleteId(null);
      setTick((value) => value + 1);
    }
  }

  const items = state.kind === "ready" ? state.items : [];
  const hasActive = items.some((item) => item.active);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">CV</h1>
      <p className="mt-1 text-sm text-muted">
        The active CV is public: it is linked from the header, the home page and the About page.
      </p>

      <section aria-label="Upload a CV" className="mt-6 rounded-lg border border-border bg-surface p-5">
        <h2 className="font-semibold">Upload a new CV</h2>
        <p className="mt-2 text-sm text-muted">Before you upload, check the PDF. Anyone can download it. Remove:</p>
        <ul className="mt-1 list-disc pl-6 text-sm text-muted">
          <li>your home address, ID number and date of birth</li>
          <li>any phone number you do not want to be public</li>
          <li>hidden details in the document properties (author name and similar)</li>
        </ul>
        <form onSubmit={onUpload} noValidate className="mt-4 space-y-3">
          <div>
            <label htmlFor="cv-file" className="font-medium">
              PDF file (up to 5 MB)
            </label>
            <input
              key={inputKey}
              id="cv-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setUploadError(null);
              }}
              aria-invalid={uploadError ? true : undefined}
              aria-describedby={uploadError ? "cv-file-error" : undefined}
              className="mt-1 block w-full text-sm"
            />
            {file && (
              <p className="mt-1 text-xs text-muted">
                {file.name} · {formatBytes(file.size)}
              </p>
            )}
            {uploadError && (
              <p id="cv-file-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                {uploadError}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "Working…" : "Upload and make active"}
          </button>
        </form>
      </section>

      <div aria-live="polite" className="mt-4 min-h-6 text-sm text-muted">
        {notice}
      </div>
      {actionError && (
        <p role="alert" className="rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {actionError}
        </p>
      )}

      <section aria-label="Uploaded CVs" className="mt-4">
        <h2 className="font-semibold">Uploaded CVs</h2>
        {state.kind === "loading" && (
          <p role="status" className="mt-3 text-muted">
            Loading…
          </p>
        )}
        {state.kind === "error" && (
          <div role="alert" className="mt-3 rounded-md border border-red-500 p-4">
            <p className="font-medium">The CV list could not be loaded.</p>
            <button
              type="button"
              onClick={() => {
                setState({ kind: "loading" });
                setTick((value) => value + 1);
              }}
              className={`${BUTTON} mt-3`}
            >
              Try again
            </button>
          </div>
        )}
        {state.kind === "ready" && items.length === 0 && (
          <p className="mt-3 text-muted">No CV uploaded yet. The site shows no CV link until you upload one.</p>
        )}
        {state.kind === "ready" && items.length > 0 && (
          <>
            {!hasActive && (
              <p className="mt-3 rounded-md border border-amber-500 p-3 text-sm">
                No CV is active, so visitors see no CV link. Activate one below or upload a new one.
              </p>
            )}
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-lg border border-border">
              {items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-medium">
                      Uploaded {formatDateTime(item.createdAt)}{" "}
                      <span
                        className={`ml-1 rounded-full border px-2 py-0.5 text-xs font-normal ${
                          item.active ? "border-green-600 text-green-700 dark:text-green-400" : "border-border text-muted"
                        }`}
                      >
                        {item.active ? "Active (public)" : "Archived"}
                      </span>
                    </p>
                    <p className="text-xs text-muted">{formatBytes(item.sizeBytes)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.active && (
                      <a href="/api/public/cv" target="_blank" rel="noopener" className="text-sm text-accent hover:underline">
                        View
                      </a>
                    )}
                    {!item.active && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void act(
                            () => adminRequest(`/media/${item.id}/activate`, { method: "PUT" }),
                            "Done. This CV is now the one visitors see.",
                          )
                        }
                        className={BUTTON}
                      >
                        Make active
                      </button>
                    )}
                    {confirmDeleteId === item.id ? (
                      <span className="flex flex-wrap items-center gap-2 text-sm">
                        <span>
                          {item.active
                            ? "Delete the public CV? The CV link will disappear from the site."
                            : "Delete permanently?"}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void act(() => adminRequest(`/media/${item.id}`, { method: "DELETE" }), "Deleted.")
                          }
                          className="rounded-md border border-red-500 px-3 py-1.5 text-red-600 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400"
                        >
                          Yes, delete
                        </button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} className={BUTTON}>
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button type="button" disabled={busy} onClick={() => setConfirmDeleteId(item.id)} className={BUTTON}>
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {state.total > items.length && (
              <p className="mt-2 text-xs text-muted">Showing the latest {items.length} of {state.total} files.</p>
            )}
            <p className="mt-3 text-xs text-muted">
              The CV link on the site appears or disappears within a minute of a change.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
