import { describe, expect, it } from "vitest";
import type { PostSummary } from "./api";
import type { MediumPost } from "./medium";
import { coverIdFor } from "./medium-cover";
import { cardOf } from "./writing-card";

const mediumPost = (image: string | null): MediumPost => ({
  title: "Yazı",
  href: "https://medium.com/@x/y",
  summary: "",
  publishedAt: "2025-11-07T10:00:00.000Z",
  tags: [],
  image,
});
const nativePost = (coverImageUrl: string | null): PostSummary => ({
  slug: "merhaba",
  title: "Merhaba",
  summary: "s",
  coverImageUrl,
  publishedAt: "2026-12-06T10:00:00Z",
  language: "tr",
  readingMinutes: 3,
  tags: [],
});

describe("cardOf", () => {
  it("describes a Medium article as an external card whose cover goes through our own server", () => {
    const image = "https://cdn-images-1.medium.com/max/1024/1*abc.png";

    expect(cardOf({ kind: "medium", post: mediumPost(image) })).toEqual({
      key: "https://medium.com/@x/y",
      href: "https://medium.com/@x/y",
      external: true,
      title: "Yazı",
      date: "2025-11-07T10:00:00.000Z",
      label: "Medium",
      image: `/medium-cover/${coverIdFor(image)}`,
    });
  });

  it("has no image when the article has no usable cover", () => {
    expect(cardOf({ kind: "medium", post: mediumPost(null) }).image).toBeNull();
  });

  it("describes a site post as an internal card and shows only covers uploaded to this site", () => {
    expect(cardOf({ kind: "native", post: nativePost("/api/public/media/abc.png") })).toMatchObject({
      href: "/blog/merhaba",
      external: false,
      label: "3 min read",
      image: "/api/public/media/abc.png",
    });
    expect(cardOf({ kind: "native", post: nativePost("https://evil.example/x.png") }).image).toBeNull();
  });
});
