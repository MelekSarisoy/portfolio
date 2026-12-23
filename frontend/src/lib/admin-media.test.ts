import { describe, expect, it } from "vitest";
import { MAX_CV_BYTES, cvUploadError, formatBytes, validateCvFile } from "./admin-media";

describe("formatBytes", () => {
  it("formats bytes, kilobytes and megabytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(59_362)).toBe("58 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });

  it("shows a dash for impossible sizes", () => {
    for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(formatBytes(value)).toBe("—");
    }
  });
});

describe("validateCvFile", () => {
  it("accepts a PDF within the limit, whatever the case of the extension", () => {
    expect(validateCvFile({ name: "cv.pdf", size: 59_362 })).toBeNull();
    expect(validateCvFile({ name: "CV.PDF", size: 1 })).toBeNull();
  });

  it("rejects other file types", () => {
    for (const name of ["cv.docx", "cv.pdf.exe", "cv", "pdf"]) {
      expect(validateCvFile({ name, size: 100 }), name).toContain("Only PDF");
    }
  });

  it("rejects empty files", () => {
    expect(validateCvFile({ name: "cv.pdf", size: 0 })).toContain("empty");
  });

  it("accepts exactly 5 MB and rejects anything larger", () => {
    expect(validateCvFile({ name: "cv.pdf", size: MAX_CV_BYTES })).toBeNull();
    expect(validateCvFile({ name: "cv.pdf", size: MAX_CV_BYTES + 1 })).toContain("larger than 5 MB");
  });
});

describe("cvUploadError", () => {
  it("explains the known failures", () => {
    expect(cvUploadError(413)).toContain("5 MB");
    expect(cvUploadError(415)).toContain("genuine PDF");
    expect(cvUploadError(400)).toContain("empty");
    expect(cvUploadError(429)).toContain("Too many");
    expect(cvUploadError(null)).toContain("could not be reached");
  });

  it("falls back to a generic message", () => {
    expect(cvUploadError(500)).toContain("could not be uploaded");
  });
});
