import { describe, expect, it } from "vitest";
import {
  formatSecret,
  lowCodesWarning,
  otpauthUri,
  recoveryCodesText,
  recoveryGenerateError,
  twoFactorEnableError,
} from "./admin-security";

describe("formatSecret", () => {
  it("groups the key in fours, upper-cased, without spaces, hyphens or padding", () => {
    expect(formatSecret("jbsw y3dp-ehpk 3pxp==")).toBe("JBSW Y3DP EHPK 3PXP");
    expect(formatSecret("ABCDEF")).toBe("ABCD EF");
  });
});

describe("otpauthUri", () => {
  it("builds an address authenticator apps understand, encoding the email", () => {
    expect(otpauthUri("a+b@x.com", "jbsw y3dp")).toBe(
      "otpauth://totp/Portfolio:a%2Bb%40x.com?secret=JBSWY3DP&issuer=Portfolio&algorithm=SHA1&digits=6&period=30",
    );
  });
});

describe("recoveryCodesText", () => {
  it("numbers the codes and explains how to keep them", () => {
    const text = recoveryCodesText(["AAAAA-22222", "BBBBB-33333"]);

    expect(text.startsWith("Portfolio admin")).toBe(true);
    expect(text).toContain("1. AAAAA-22222");
    expect(text).toContain("2. BBBBB-33333");
    expect(text).toContain("works once");
  });
});

describe("messages", () => {
  it("warns when recovery codes are missing or running out", () => {
    expect(lowCodesWarning(0)).toContain("No recovery codes");
    expect(lowCodesWarning(1)).toContain("Only 1 recovery code left");
    expect(lowCodesWarning(3)).toContain("Only 3 recovery codes left");
    expect(lowCodesWarning(4)).toBeNull();
    expect(lowCodesWarning(10)).toBeNull();
  });

  it("explains why generating or enabling failed", () => {
    expect(recoveryGenerateError(400)).toContain("password");
    expect(recoveryGenerateError(429)).toContain("Too many");
    expect(recoveryGenerateError(409)).toContain("two-factor");
    expect(recoveryGenerateError(null)).toContain("could not be reached");
    expect(recoveryGenerateError(500)).toContain("could not be generated");
    expect(twoFactorEnableError(400)).toContain("not correct");
    expect(twoFactorEnableError(409)).toContain("already on");
    expect(twoFactorEnableError(null)).toContain("could not be reached");
  });
});
