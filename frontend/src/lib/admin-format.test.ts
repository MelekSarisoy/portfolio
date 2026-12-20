import { describe, expect, it } from "vitest";
import { formatDateTime, previewOf, safeMailtoHref } from "./admin-format";

describe("safeMailtoHref", () => {
  it("builds a mailto link for plain addresses and encodes the subject", () => {
    expect(safeMailtoHref("ayse@example.com")).toBe("mailto:ayse@example.com");
    expect(safeMailtoHref("a.b+tag@mail.example.co.uk", "Re: your message")).toBe(
      "mailto:a.b+tag@mail.example.co.uk?subject=Re%3A%20your%20message",
    );
  });

  it("trims surrounding whitespace", () => {
    expect(safeMailtoHref("  ayse@example.com  ")).toBe("mailto:ayse@example.com");
  });

  it("refuses anything that could add recipients or change the link", () => {
    const attacks = [
      "a@b.com?bcc=evil@x.com",
      "a b@x.com",
      "a@x.com,evil@y.com",
      "<a@x.com>",
      "a@x.com\r\nBcc: e@y.com",
      "javascript:alert(1)",
      "a%2Cb@x.com",
      '"a"@x.com',
      "a@x",
      "",
    ];
    for (const attack of attacks) {
      expect(safeMailtoHref(attack), attack).toBeNull();
    }
  });

  it("refuses addresses that are too long", () => {
    expect(safeMailtoHref(`${"a".repeat(250)}@example.com`)).toBeNull();
  });
});

describe("formatDateTime", () => {
  it("formats in the requested time zone", () => {
    const text = formatDateTime("2026-12-16T13:05:00Z", "UTC");

    expect(text).toContain("16 Dec 2026");
    expect(text).toContain("13:05");
  });

  it("shows a dash for dates it cannot read", () => {
    expect(formatDateTime("not a date")).toBe("—");
    expect(formatDateTime("")).toBe("—");
  });
});

describe("previewOf", () => {
  it("collapses whitespace and line breaks into single spaces", () => {
    expect(previewOf("  Merhaba\n\n  dünya\t!  ")).toBe("Merhaba dünya !");
  });

  it("truncates long text with an ellipsis", () => {
    const preview = previewOf("a".repeat(100));

    expect(preview).toHaveLength(81);
    expect(preview.endsWith("…")).toBe(true);
  });

  it("returns an empty string for empty input", () => {
    expect(previewOf("")).toBe("");
    expect(previewOf("   \n ")).toBe("");
  });
});
