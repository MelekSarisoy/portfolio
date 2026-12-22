"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/admin-format";
import type { AdminPost, PageResponse, PostStatus, PostVisibility } from "@/lib/admin-types";

type Filter = PostStatus | "ALL";
type View = { query: string; data: PageResponse<AdminPost> | null };

const PAGE_SIZE = 20;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Drafts" },
  { value: "PUBLISHED", label: "Published" },
];
const BADGE: Record<PostVisibility, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "border-border text-muted" },
  SCHEDULED: { label: "Scheduled", className: "border-amber-500 text-amber-700 dark:text-amber-400" },
  LIVE: { label: "Live", className: "border-green-600 text-green-700 dark:text-green-400" },
};
const BUTTON = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-60";

export function PostList() {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [view, setView] = useState<View | null>(null);
  const query = `${filter}|${page}`;

  useEffect(() => {
    let cancelled = false;
    const statusPart = filter === "ALL" ? "" : `&status=${filter}`;
    adminRequest<PageResponse<AdminPost>>(`/posts?page=${page}&size=${PAGE_SIZE}${statusPart}`)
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
  }, [filter, page, query, tick]);

  // Filtre ya da sayfa değiştiyse eski sorgunun verisi gösterilmez.
  const current = view !== null && view.query === query ? view : null;
  const data = current?.data ?? null;
  const failed = current !== null && current.data === null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
        <Link
          href="/admin/posts/new"
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          New post
        </Link>
      </div>

      <div role="group" aria-label="Filter by status" className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filter === option.value}
            onClick={() => {
              setFilter(option.value);
              setPage(0);
            }}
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

      {failed ? (
        <div role="alert" className="mt-6 rounded-md border border-red-500 p-4">
          <p className="font-medium">The posts could not be loaded.</p>
          <button type="button" onClick={() => setTick((value) => value + 1)} className={`${BUTTON} mt-3`}>
            Try again
          </button>
        </div>
      ) : data === null ? (
        <p role="status" className="mt-6 text-muted">
          Loading…
        </p>
      ) : data.items.length === 0 ? (
        <p className="mt-6 text-muted">No posts here yet.</p>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border">
            {data.items.map((post) => (
              <li key={post.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/posts/${post.id}`} className="break-words font-medium hover:text-accent">
                    {post.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">
                    {post.status === "PUBLISHED" && post.publishedAt
                      ? `Publish date: ${formatDateTime(post.publishedAt)}`
                      : `Created: ${formatDateTime(post.createdAt)}`}{" "}
                    · {post.language.toUpperCase()} · {post.readingMinutes} min read
                  </p>
                  {post.tags.length > 0 && (
                    <p className="mt-1 break-words text-xs text-muted">{post.tags.map((tag) => tag.name).join(", ")}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${BADGE[post.visibility].className}`}>
                    {BADGE[post.visibility].label}
                  </span>
                  {post.visibility === "LIVE" && (
                    <a
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      target="_blank"
                      rel="noopener"
                      className="text-sm text-accent hover:underline"
                    >
                      View
                    </a>
                  )}
                </div>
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
  );
}
