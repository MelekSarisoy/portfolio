import { describe, expect, it } from "vitest";
import { SETTING_FIELDS, emptySettings, validateSettings } from "./admin-settings";

const KEY = "public.medium_url";

describe("the Medium address setting", () => {
  it("is a link field of at most 500 characters", () => {
    expect(SETTING_FIELDS.find((field) => field.key === KEY)).toMatchObject({ kind: "url", maxLength: 500, multiline: false });
  });

  it("accepts an https profile address and an empty value", () => {
    expect(validateSettings({ ...emptySettings(), [KEY]: "https://medium.com/@melek_sarisoy" })).toEqual({});
    expect(validateSettings({ ...emptySettings(), [KEY]: "" })).toEqual({});
  });

  it("rejects anything that does not start with https://", () => {
    for (const value of ["medium.com/@x", "http://medium.com/@x", "javascript:alert(1)", "https://exa mple.com"]) {
      expect(validateSettings({ ...emptySettings(), [KEY]: value })[KEY], value).toBeDefined();
    }
  });
});
