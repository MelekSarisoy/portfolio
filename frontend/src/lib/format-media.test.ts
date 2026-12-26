import { describe, expect, it } from "vitest";
import { isSiteMediaPath, safeImageUrl } from "./format";

describe("isSiteMediaPath", () => {
  it("accepts the addresses of uploaded images", () => {
    for (const extension of ["png", "jpg", "jpeg", "gif", "webp"]) {
      expect(isSiteMediaPath(`/api/public/media/3f2c1d9e-1111-4222-8333-444455556666.${extension}`), extension).toBe(true);
    }
  });

  it("rejects everything that is not exactly an uploaded image of this site", () => {
    const bad = [
      "",
      "https://example.com/a.png",
      "http://example.com/a.png",
      "//evil.example/a.png",
      "javascript:alert(1)",
      "data:image/png;base64,AAAA",
      "/other/a.png",
      "/api/public/media/../a.png",
      "/api/public/media/sub/a.png",
      "/api/public/media/a.svg",
      "/api/public/media/a.png?x=1",
      "/api/public/media/a.png#x",
      "/api/public/media/.png",
      "/api/public/media/a b.png",
      `/api/public/media/${"a".repeat(65)}.png`,
      " /api/public/media/a.png",
      "/api/public/media/a.png\n",
    ];
    for (const value of bad) {
      expect(isSiteMediaPath(value), JSON.stringify(value)).toBe(false);
    }
  });

  it("is what safeImageUrl uses, and safeImageUrl copes with missing values", () => {
    expect(safeImageUrl("/api/public/media/abc.png")).toBe("/api/public/media/abc.png");
    expect(safeImageUrl("https://example.com/a.png")).toBeNull();
    expect(safeImageUrl(null)).toBeNull();
    expect(safeImageUrl(undefined)).toBeNull();
    expect(safeImageUrl("")).toBeNull();
  });
});
