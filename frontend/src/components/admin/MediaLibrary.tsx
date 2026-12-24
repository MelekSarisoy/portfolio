"use client";

import { useEffect, useState } from "react";
import { BUTTON } from "@/components/admin/FormField";
import { adminRequest } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/admin-format";
import { AdminApiError } from "@/lib/admin-http";
import { processImage } from "@/lib/admin-image-processing";
import { MAX_BATCH, MAX_IMAGE_BYTES, imageUploadError, markdownFor, planImage } from "@/lib/admin-images";
import { formatBytes } from "@/lib/admin-media";
import type { AdminMedia, PageResponse } from "@/lib/admin-types";

type UploadResult = { name: string; ok: boolean; message: string };
type View = { query: string; data: PageResponse<AdminMedia> | null };

const PAGE_SIZE = 24;

async function uploadOne(original: File): Promise<UploadResult> {
  const name = original.name;
  const plan = planImage(original);
  if (plan.action === "reject") {
    return { name, ok: false, message: plan.reason };
  }

  let file = original;
  if (plan.action === "process") {
    try {
      file = await processImage(original, plan);
    } catch {
      return { name, ok: false, message: "This image could not be processed in the browser, so it was not uploaded." };
    }
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { name, ok: false, message: `Still larger than 5 MB after shrinking (${formatBytes(file.size)}).` };
  }

  try {
    const form = new FormData();
    form.append("file", file);
    await adminRequest<AdminMedia>("/media/images", { method: "POST", form });
    const detail = plan.action === "process" ? `${formatBytes(original.size)} → ${formatBytes(file.size)}` : formatBytes(file.size);
    return { name, ok: true, message: `Uploaded (${detail}).` };
  } catch (error) {
    return { name, ok: false, message: imageUploadError(error instanceof AdminApiError ? error.status : null) };
  }
}

export function MediaLibrary() {
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [view, setView] = useState<View | null>(null);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [alts, setAlts] = useState<Record<number, string>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = String(page);

  useEffect(() => {
    let cancelled = false;
    adminRequest<PageResponse<AdminMedia>>(`/media?kind=IMAGE&page=${page}&size=${PAGE_SIZE}`)
      .then((data) => {
        if (!cancelled) {
          setView({ query, data });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setView({ query, data: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [page, query, tick]);

  useEffect(() => {
    if (copied === null) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const current = view !== null && view.query === query ? view : null;
  const data = current?.data ?? null;
  const failed = current !== null && current.data === null;
  const items = data?.items ?? [];

  async function onFilesChosen(files: FileList | null) {
    if (!files || files.length === 0 || busy) {
      return;
    }
    const chosen = Array.from(files);
    if (chosen.length > MAX_BATCH) {
      setResults([{ name: "—", ok: false, message: `Choose at most ${MAX_BATCH} files at a time.` }]);
      setInputKey((value) => value + 1);
      return;
    }
    setBusy(true);
    setResults([]);
    const outcome: UploadResult[] = [];
    for (const original of chosen) {
      outcome.push(await uploadOne(original));
      setResults([...outcome]);
    }
    setBusy(false);
    setInputKey((value) => value + 1);
    setPage(0);
    setTick((value) => value + 1);
  }

  async function copy(text: string, tag: string) {
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy(null);
      setCopied(tag);
    } catch {
      setManualCopy(text); // pano erişimi yoksa metni seçilebilir bir kutuda göster
    }
  }

  async function remove(id: number) {
    if (busy) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await adminRequest(`/media/${id}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      if (items.length === 1 && page > 0) {
        setPage((value) => value - 1);
      }
    } catch (error) {
      setActionError(
        error instanceof AdminApiError && error.status === 404
          ? "That image no longer exists."
          : "The image could not be deleted. Please try again.",
      );
    } finally {
      setBusy(false);
      setTick((value) => value + 1);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Upload images, then copy the Markdown code into a post or the address into a cover image field. Photos are
        shrunk to at most 1600 pixels and re-encoded in your browser, which also removes hidden location data (EXIF).
        GIFs are uploaded as they are.
      </p>

      <section aria-label="Upload images" className="mt-6 rounded-lg border border-border bg-surface p-5">
        <label htmlFor="image-files" className="font-medium">
          Choose images (PNG, JPEG, WebP or GIF, up to {MAX_BATCH} at a time)
        </label>
        <input
          key={inputKey}
          id="image-files"
          type="file"
          multiple
          disabled={busy}
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => void onFilesChosen(e.target.files)}
          className="mt-2 block w-full text-sm"
        />
        <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
          {busy ? "Processing and uploading…" : ""}
        </p>
        {results.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {results.map((result, index) => (
              <li
                key={`${result.name}-${index}`}
                role={result.ok ? undefined : "alert"}
                className={result.ok ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}
              >
                <span className="font-medium">{result.name}:</span> {result.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      {manualCopy !== null && (
        <div className="mt-4 rounded-md border border-amber-500 p-3 text-sm">
          <p>Your browser did not allow copying. Select the text below and copy it yourself:</p>
          <input
            readOnly
            value={manualCopy}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Text to copy"
            className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs"
          />
        </div>
      )}
      {actionError && (
        <p role="alert" className="mt-4 rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {actionError}
        </p>
      )}

      <section aria-label="Uploaded images" className="mt-6">
        <h2 className="font-semibold">Uploaded images</h2>
        {failed ? (
          <div role="alert" className="mt-3 rounded-md border border-red-500 p-4">
            <p className="font-medium">The images could not be loaded.</p>
            <button type="button" onClick={() => setTick((value) => value + 1)} className={`${BUTTON} mt-3`}>
              Try again
            </button>
          </div>
        ) : data === null ? (
          <p role="status" className="mt-3 text-muted">
            Loading…
          </p>
        ) : items.length === 0 ? (
          <p className="mt-3 text-muted">No images yet.</p>
        ) : (
          <>
            <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const alt = alts[item.id] ?? "";
                const url = item.url ?? "";
                return (
                  <li key={item.id} className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
                    <div className="flex h-40 items-center justify-center bg-background">
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-sm text-muted">No preview</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <p className="text-xs text-muted">
                        {formatBytes(item.sizeBytes)} · {formatDateTime(item.createdAt)}
                      </p>
                      <div>
                        <label htmlFor={`alt-${item.id}`} className="text-sm font-medium">
                          Alt text
                        </label>
                        <input
                          id={`alt-${item.id}`}
                          type="text"
                          maxLength={200}
                          value={alt}
                          onChange={(e) => setAlts((current) => ({ ...current, [item.id]: e.target.value }))}
                          placeholder="Describe the image briefly"
                          className="mt-1 w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="mt-auto flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!url}
                          onClick={() => void copy(markdownFor(url, alt), `${item.id}:md`)}
                          className={BUTTON}
                        >
                          {copied === `${item.id}:md` ? "Copied ✓" : "Copy Markdown"}
                        </button>
                        <button type="button" disabled={!url} onClick={() => void copy(url, `${item.id}:url`)} className={BUTTON}>
                          {copied === `${item.id}:url` ? "Copied ✓" : "Copy address"}
                        </button>
                        {confirmDeleteId === item.id ? (
                          <span className="flex flex-wrap items-center gap-2 text-sm">
                            <span>Delete? Posts using it will show a broken image.</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void remove(item.id)}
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
                    </div>
                  </li>
                );
              })}
            </ul>
            {data.totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className={BUTTON}>
                  ← Newer
                </button>
                <span className="text-sm text-muted">
                  Page {page + 1} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= data.totalPages}
                  onClick={() => setPage(page + 1)}
                  className={BUTTON}
                >
                  Older →
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
