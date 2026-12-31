import { describe, expect, it } from "vitest";
import { normalizeLoginCode } from "./admin-login-code";

describe("normalizeLoginCode", () => {
  it("accepts a 6-digit code, ignoring spaces and hyphens", () => {
    expect(normalizeLoginCode("123456")).toEqual({ code: "123456", error: null });
    expect(normalizeLoginCode(" 123 456 ")).toEqual({ code: "123456", error: null });
    expect(normalizeLoginCode("123-456")).toEqual({ code: "123456", error: null });
  });

  it("accepts a recovery code in any case, with or without the hyphen", () => {
    expect(normalizeLoginCode("ABCDE-23456")).toEqual({ code: "ABCDE23456", error: null });
    expect(normalizeLoginCode("abcde 23456")).toEqual({ code: "ABCDE23456", error: null });
    expect(normalizeLoginCode("abcde23456")).toEqual({ code: "ABCDE23456", error: null });
  });

  it("sends nothing for an empty field, so accounts without two-factor still sign in", () => {
    expect(normalizeLoginCode("")).toEqual({ code: "", error: null });
    expect(normalizeLoginCode("   ")).toEqual({ code: "", error: null });
  });

  it("explains what is accepted when the input is neither", () => {
    for (const bad of ["12345", "1234567", "ABCDE-2345", "ABCDE-234567", "ABCDE-2345!", "ıııııııııı"]) {
      const result = normalizeLoginCode(bad);

      expect(result.code, bad).toBe("");
      expect(result.error, bad).toContain("recovery code");
    }
  });
});
