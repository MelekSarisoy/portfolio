import { describe, expect, it } from "vitest";
import { AdminApiError, readCookie, toApiError } from "./admin-http";

describe("readCookie", () => {
  it("finds a cookie among several", () => {
    expect(readCookie("XSRF-TOKEN", "a=1; XSRF-TOKEN=abc123; b=2")).toBe("abc123");
  });

  it("does not confuse cookies whose names merely contain the wanted name", () => {
    expect(readCookie("XSRF-TOKEN", "OLD-XSRF-TOKEN=bad; XSRF-TOKEN-X=bad2")).toBeNull();
    expect(readCookie("XSRF-TOKEN", "XSRF-TOKEN-OLD=bad; XSRF-TOKEN=good")).toBe("good");
  });

  it("returns null when the cookie is missing or the header is empty", () => {
    expect(readCookie("XSRF-TOKEN", "a=1; b=2")).toBeNull();
    expect(readCookie("XSRF-TOKEN", "")).toBeNull();
    expect(readCookie("XSRF-TOKEN", "garbage-without-equals")).toBeNull();
  });

  it("decodes percent-encoded values", () => {
    expect(readCookie("t", "t=a%2Fb%3D")).toBe("a/b=");
  });

  it("returns null for malformed encoding instead of throwing", () => {
    expect(readCookie("t", "t=%E0%A4%A")).toBeNull();
  });

  it("keeps equals signs inside the value", () => {
    expect(readCookie("t", "t=abc==")).toBe("abc==");
  });
});

describe("toApiError", () => {
  it("extracts the detail and the per-field errors", () => {
    const error = toApiError(400, { detail: "Validation failed", errors: { title: "boş olamaz", slug: "geçersiz" } });

    expect(error).toBeInstanceOf(AdminApiError);
    expect(error.status).toBe(400);
    expect(error.detail).toBe("Validation failed");
    expect(error.fieldErrors).toEqual({ title: "boş olamaz", slug: "geçersiz" });
  });

  it("ignores values that are not strings and bodies that are not objects", () => {
    expect(toApiError(400, { detail: 42, errors: { a: 1, b: "ok" } }).fieldErrors).toEqual({ b: "ok" });
    for (const body of [null, undefined, "text", 7, [], { errors: ["x"] }]) {
      const error = toApiError(500, body);
      expect(error.detail).toBeNull();
      expect(error.fieldErrors).toEqual({});
    }
  });

  it("falls back to a generic message that names the status", () => {
    expect(toApiError(401, null).message).toContain("401");
  });
});
