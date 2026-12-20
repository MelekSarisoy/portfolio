"use client";

import { useEffect, useState } from "react";
import { MessageBody } from "@/components/admin/MessageBody";
import { adminRequest } from "@/lib/admin-api";
import { formatDateTime, previewOf, safeMailtoHref } from "@/lib/admin-format";
import { AdminApiError } from "@/lib/admin-http";
import type { AdminMessage, MessageStatus, PageResponse } from "@/lib/admin-types";

type Filter = MessageStatus | "ALL";
type View = { query: string; key: string; data: PageResponse<AdminMessage> | null };

const PAGE_SIZE = 20;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "NEW", label: "New" },
  { value: "READ", label: "Read" },
  { value: "ARCHIVED", label: "Archived" },
];
const STATUS_LABEL: Record<MessageStatus, string> = { NEW: "New", READ: "Read", ARCHIVED: "Archived" };
const BUTTON = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-60";

export function MessageInbox() {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [view, setView] = useState<View | null>(null);
  const [unread, setUnread] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = `${filter}|${page}`;
  const requestKey = `${query}|${tick}`;

  useEffect(() => {
    let cancelled = false;
    const statusPart = filter === "ALL" ? "" : `&status=${filter}`;
    adminRequest<PageResponse<AdminMessage>>(`/messages?page=${page}&size=${PAGE_SIZE}${statusPart}`)
      .then((data) => {
        if (!cancelled) {
          setView({ query, key: requestKey, data });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setView({ query, key: requestKey, data: null });
        }
      });
    adminRequest<{ count: number }>("/messages/unread-count")
      .then((result) => {
        if (!cancelled) {
          setUnread(result.count);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUnread(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filter, page, query, requestKey]);

  // Filtre ya da sayfa değiştiyse eski sorgunun verisi gösterilmez.
  const current = view !== null && view.query === query ? view : null;
  const data = current?.data ?? null;
  const failed = current !== null && current.data === null;
  const items = data?.items ?? [];
  const selected = items.find((message) => message.id === selectedId) ?? null;
  const mailto = selected ? safeMailtoHref(selected.email, "Re: your message") : null;

  async function mutate(action: () => Promise<unknown>, onSuccess?: () => void) {
    if (busy) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await action();
      onSuccess?.();
    } catch (error) {
      setActionError(
        error instanceof AdminApiError && error.status === 404
          ? "That message no longer exists."
          : "The action could not be completed. Please try again.",
      );
    } finally {
      setBusy(false);
      setTick((value) => value + 1);
    }
  }

  function setStatus(id: number, status: MessageStatus) {
    return mutate(() => adminRequest(`/messages/${id}/status`, { method: "PUT", json: { status } }));
  }

  function remove(id: number) {
    return mutate(
      () => adminRequest(`/messages/${id}`, { method: "DELETE" }),
      () => {
        setSelectedId(null);
        setConfirmDeleteId(null);
        // Son sayfadaki tek mesajı sildiysek bir önceki sayfaya dön.
        if (items.length === 1 && page > 0) {
          setPage((value) => value - 1);
        }
      },
    );
  }

  function select(message: AdminMessage) {
    setConfirmDeleteId(null);
    setActionError(null);
    setSelectedId(message.id);
    if (message.status === "NEW" && !busy) {
      void setStatus(message.id, "READ");
    }
  }

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(0);
    setSelectedId(null);
    setConfirmDeleteId(null);
    setActionError(null);
  }

  function changePage(next: number) {
    setPage(next);
    setSelectedId(null);
    setConfirmDeleteId(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Messages</h1>
        <p className="text-sm text-muted" aria-live="polite">
          {unread === null ? "" : `${unread} unread`}
        </p>
      </div>

      <div role="group" aria-label="Filter by status" className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filter === option.value}
            onClick={() => changeFilter(option.value)}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === option.value
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border text-muted hover:border-accent hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {actionError && (
        <p role="alert" className="mt-4 rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {actionError}
        </p>
      )}

      {failed ? (
        <div role="alert" className="mt-6 rounded-md border border-red-500 p-4">
          <p className="font-medium">The messages could not be loaded.</p>
          <button type="button" onClick={() => setTick((value) => value + 1)} className={`${BUTTON} mt-3`}>
            Try again
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section aria-label="Message list">
            {data === null ? (
              <p role="status" className="text-muted">
                Loading…
              </p>
            ) : items.length === 0 ? (
              <p className="text-muted">No messages here.</p>
            ) : (
              <>
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                  {items.map((message) => (
                    <li key={message.id}>
                      <button
                        type="button"
                        onClick={() => select(message)}
                        aria-current={message.id === selectedId ? "true" : undefined}
                        className={`block w-full px-4 py-3 text-left hover:bg-surface ${
                          message.id === selectedId ? "bg-surface" : ""
                        }`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className={`truncate ${message.status === "NEW" ? "font-semibold" : ""}`}>
                            {message.name}
                          </span>
                          <span className="shrink-0 text-xs text-muted">{formatDateTime(message.createdAt)}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-muted">{previewOf(message.body)}</span>
                        {message.status !== "READ" && (
                          <span className="mt-1 inline-block rounded border border-border px-1.5 text-xs text-muted">
                            {STATUS_LABEL[message.status]}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                {data.totalPages > 1 && (
                  <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
                    <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)} className={BUTTON}>
                      ← Newer
                    </button>
                    <span className="text-sm text-muted">
                      Page {page + 1} of {data.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page + 1 >= data.totalPages}
                      onClick={() => changePage(page + 1)}
                      className={BUTTON}
                    >
                      Older →
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>

          <section aria-label="Message">
            {selected === null ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-muted">Select a message to read it.</p>
            ) : (
              <article className="rounded-lg border border-border bg-surface p-5">
                <h2 className="break-words text-lg font-semibold">{selected.name}</h2>
                <p className="mt-1 break-all text-sm text-muted">
                  {mailto ? (
                    <a href={mailto} className="text-accent hover:underline">
                      {selected.email}
                    </a>
                  ) : (
                    selected.email
                  )}
                </p>
                <p className="mt-1 text-xs text-muted">
                  <time dateTime={selected.createdAt}>{formatDateTime(selected.createdAt)}</time> ·{" "}
                  {STATUS_LABEL[selected.status]}
                </p>
                <div className="mt-4">
                  <MessageBody text={selected.body} />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {mailto && (
                    <a href={mailto} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground hover:opacity-90">
                      Reply by email
                    </a>
                  )}
                  {selected.status !== "READ" && (
                    <button type="button" disabled={busy} onClick={() => void setStatus(selected.id, "READ")} className={BUTTON}>
                      Mark as read
                    </button>
                  )}
                  {selected.status !== "NEW" && (
                    <button type="button" disabled={busy} onClick={() => void setStatus(selected.id, "NEW")} className={BUTTON}>
                      Mark as unread
                    </button>
                  )}
                  {selected.status !== "ARCHIVED" ? (
                    <button type="button" disabled={busy} onClick={() => void setStatus(selected.id, "ARCHIVED")} className={BUTTON}>
                      Archive
                    </button>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => void setStatus(selected.id, "READ")} className={BUTTON}>
                      Move to inbox
                    </button>
                  )}
                  {confirmDeleteId === selected.id ? (
                    <span className="flex items-center gap-2 text-sm">
                      <span>Delete permanently?</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void remove(selected.id)}
                        className="rounded-md border border-red-500 px-3 py-1.5 text-red-600 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400"
                      >
                        Yes, delete
                      </button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className={BUTTON}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => setConfirmDeleteId(selected.id)} className={BUTTON}>
                      Delete
                    </button>
                  )}
                </div>
              </article>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
