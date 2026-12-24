import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  MAX_INPUT_BYTES,
  fitWithin,
  imageUploadError,
  markdownFor,
  planImage,
} from "./admin-images";

describe("fitWithin", () => {
  it("scales the longest side down to the limit and keeps the proportions", () => {
    expect(fitWithin(3000, 2000, 1600)).toEqual({ width: 1600, height: 1067 });
    expect(fitWithin(2000, 4000, 1600)).toEqual({ width: 800, height: 1600 });
  });

  it("never enlarges an image that already fits", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });

  it("never produces a zero-sized side", () => {
    expect(fitWithin(10_000, 1, 1600)).toEqual({ width: 1600, height: 1 });
  });
});

describe("planImage", () => {
  it("processes JPEG, PNG and WebP and re-encodes them in the same format", () => {
    expect(planImage({ size: 1000, type: "image/jpeg" })).toEqual({ action: "process", type: "image/jpeg", quality: 0.85 });
    expect(planImage({ size: 1000, type: "image/webp" })).toEqual({ action: "process", type: "image/webp", quality: 0.85 });
    expect(planImage({ size: 1000, type: "image/png" })).toEqual({ action: "process", type: "image/png", quality: undefined });
  });

  it("passes small GIFs through unchanged", () => {
    expect(planImage({ size: 1000, type: "image/gif" })).toEqual({ action: "passthrough" });
    expect(planImage({ size: MAX_IMAGE_BYTES, type: "image/gif" })).toEqual({ action: "passthrough" });
  });

  it("refuses GIFs that are over the size limit, because they cannot be resized", () => {
    const plan = planImage({ size: MAX_IMAGE_BYTES + 1, type: "image/gif" });

    expect(plan.action).toBe("reject");
    expect(plan.action === "reject" && plan.reason).toContain("GIF");
  });

  it("refuses other types, including SVG", () => {
    for (const type of ["image/svg+xml", "application/pdf", "image/heic", "text/html", ""]) {
      expect(planImage({ size: 1000, type }).action, type).toBe("reject");
    }
  });

  it("refuses empty files and inputs that are too large to process", () => {
    expect(planImage({ size: 0, type: "image/png" }).action).toBe("reject");
    expect(planImage({ size: MAX_INPUT_BYTES, type: "image/jpeg" }).action).toBe("process");
    expect(planImage({ size: MAX_INPUT_BYTES + 1, type: "image/jpeg" }).action).toBe("reject");
  });
});

describe("markdownFor", () => {
  it("builds image Markdown from the address and the alt text", () => {
    expect(markdownFor("/api/public/media/a.png", "A red square")).toBe("![A red square](/api/public/media/a.png)");
  });

  it("escapes characters that would break the syntax and flattens line breaks", () => {
    expect(markdownFor("/x.png", "a [b] \\ c\nd")).toBe("![a \\[b\\] \\\\ c d](/x.png)");
  });

  it("accepts an empty alt text", () => {
    expect(markdownFor("/x.png", "")).toBe("![](/x.png)");
    expect(markdownFor("/x.png", "  \n ")).toBe("![](/x.png)");
  });
});

describe("imageUploadError", () => {
  it("explains the known failures", () => {
    expect(imageUploadError(413)).toContain("5 MB");
    expect(imageUploadError(415)).toContain("did not recognise");
    expect(imageUploadError(400)).toContain("empty");
    expect(imageUploadError(429)).toContain("Too many");
    expect(imageUploadError(null)).toContain("could not be reached");
  });

  it("falls back to a generic message", () => {
    expect(imageUploadError(500)).toContain("could not be uploaded");
  });
});
