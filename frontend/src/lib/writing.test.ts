import { describe, expect, it } from "vitest";
import type { PostSummary } from "./api";
import type { MediumPost } from "./medium";
import { latestWriting } from "./writing";

const native = (slug: string, publishedAt: string): PostSummary => ({
  slug,
  title: slug,
  summary: "özet",
  coverImageUrl: null,
  publishedAt,
  language: "tr",
  readingMinutes: 1,
  tags: [],
});
const medium = (href: string, publishedAt: string): MediumPost => ({
  title: href,
  href,
  summary: "",
  publishedAt,
  tags: [],
  image: null,
});
const ids = (items: ReturnType<typeof latestWriting>) =>
  items.map((item) => (item.kind === "native" ? `n:${item.post.slug}` : `m:${item.post.href}`));

describe("latestWriting", () => {
  it("merges both sources, newest first", () => {
    const result = latestWriting(
      [native("a", "2026-12-07T14:23:57.029215Z"), native("b", "2026-01-01T00:00:00Z")],
      [medium("m1", "2025-11-07T10:00:00.000Z"), medium("m2", "2026-12-10T08:00:00.000Z")],
      10,
    );

    expect(ids(result)).toEqual(["m:m2", "n:a", "n:b", "m:m1"]);
  });

  it("respects the limit and copes with empty input", () => {
    const sources = [native("a", "2026-12-07T00:00:00Z")];
    const more = [medium("m1", "2026-12-08T00:00:00Z"), medium("m2", "2026-12-06T00:00:00Z")];

    expect(ids(latestWriting(sources, more, 2))).toEqual(["m:m1", "n:a"]);
    expect(latestWriting(sources, more, 0)).toEqual([]);
    expect(latestWriting([], [], 3)).toEqual([]);
  });

  it("puts items with an unreadable date last", () => {
    const result = latestWriting([native("broken", "garbage")], [medium("m1", "2025-11-07T10:00:00.000Z")], 5);

    expect(ids(result)).toEqual(["m:m1", "n:broken"]);
  });
});
