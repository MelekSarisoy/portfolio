import type { PostSummary } from "@/lib/api";
import type { MediumPost } from "@/lib/medium";

export type WritingItem = { kind: "medium"; post: MediumPost } | { kind: "native"; post: PostSummary };

function time(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/** Sitedeki ve Medium'daki yazıları tarihe göre (yeni önce) birleştirir. Geçersiz tarih en eski sayılır. */
export function latestWriting(native: PostSummary[], medium: MediumPost[], limit: number): WritingItem[] {
  const all: WritingItem[] = [
    ...native.map((post): WritingItem => ({ kind: "native", post })),
    ...medium.map((post): WritingItem => ({ kind: "medium", post })),
  ];
  all.sort((a, b) => time(b.post.publishedAt) - time(a.post.publishedAt));
  return all.slice(0, Math.max(0, limit));
}
