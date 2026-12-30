import { describe, expect, it } from "vitest";
import { coverIdFor, coverPathFor } from "./medium-cover";

describe("coverIdFor", () => {
  it("is a stable 20-character hex id that differs per address", () => {
    const first = coverIdFor("https://cdn-images-1.medium.com/max/1024/1*a.png");

    expect(first).toMatch(/^[0-9a-f]{20}$/);
    expect(coverIdFor("https://cdn-images-1.medium.com/max/1024/1*a.png")).toBe(first);
    expect(coverIdFor("https://cdn-images-1.medium.com/max/1024/1*b.png")).not.toBe(first);
  });
});

describe("coverPathFor", () => {
  it("points at our own server and is empty without an image", () => {
    const image = "https://cdn-images-1.medium.com/max/1024/1*a.png";

    expect(coverPathFor(image)).toBe(`/medium-cover/${coverIdFor(image)}`);
    expect(coverPathFor(null)).toBeNull();
  });
});
