"use client";

import { useEffect, useRef, useState } from "react";
import { BUTTON } from "@/components/admin/FormField";
import { adminRequest } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/admin-format";
import { formatBytes } from "@/lib/admin-media";
import type { AdminMedia, PageResponse } from "@/lib/admin-types";

type View = { page: number; data: PageResponse<AdminMedia> | null };

const PAGE_SIZE = 12;

/** Kütüphaneden görsel seçtiren pencere. Tarayıcının kendi <dialog> öğesi: Esc kapatır, odak pencerede kalır. */
export function MediaPicker({
  title,
  onSelect,
  onClose,
}: {
  title: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminRequest<PageResponse<AdminMedia>>(`/media?kind=IMAGE&page=${page}&size=${PAGE_SIZE}`)
      .then((data) => {
        if (!cancelled) {
          setView({ page, data });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setView({ page, data: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [page, tick]);

  const current = view !== null && view.page === page ? view : null;
  const data = current?.data ?? null;
  const failed = current !== null && current.data === null;
  const items = data?.items ?? [];

  return (
    <dialog
      ref={dialog}
      aria-labelledby="picker-title"
      onClose={onClose}
      onClick={(event) => {
        // Pencerenin dışına (karartılmış alana) tıklamak kapatır.
        if (event.target === event.currentTarget) {
          dialog.current?.close();
        }
      }}
      className="m-auto max-h-[85vh] w-[min(56rem,92vw)] overflow-auto rounded-xl border border-border bg-background p-0 text-foreground backdrop:bg-black/60"
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="picker-title" className="text-lg font-semibold">
            {title}
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} className={BUTTON}>
            Close
          </button>
        </div>

        {failed ? (
          <div role="alert" className="mt-4 rounded-md border border-red-500 p-4">
            <p className="font-medium">The images could not be loaded.</p>
            <button type="button" onClick={() => setTick((value) => value + 1)} className={`${BUTTON} mt-3`}>
              Try again
            </button>
          </div>
        ) : data === null ? (
          <p role="status" className="mt-4 text-muted">
            Loading…
          </p>
        ) : items.length === 0 ? (
          <p className="mt-4 text-muted">
            No images yet.{" "}
            <a href="/admin/media" target="_blank" rel="noopener" className="text-accent hover:underline">
              Upload some in the Media library
            </a>{" "}
            (opens in a new tab), then reopen this window.
          </p>
        ) : (
          <>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={!item.url}
                    onClick={() => item.url && onSelect(item.url)}
                    aria-label={`Use the image uploaded on ${formatDateTime(item.createdAt)}`}
                    className="block w-full overflow-hidden rounded-lg border border-border bg-surface text-left hover:border-accent focus-visible:border-accent disabled:opacity-60"
                  >
                    <span className="flex h-28 items-center justify-center bg-background">
                      {item.url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                      )}
                    </span>
                    <span className="block px-3 py-2 text-xs text-muted">
                      {formatBytes(item.sizeBytes)} · {formatDateTime(item.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {data.totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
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
      </div>
    </dialog>
  );
}
