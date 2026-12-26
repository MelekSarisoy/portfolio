import { describe, expect, it } from "vitest";
import { AdminApiError } from "./admin-http";
import {
  SETTING_FIELDS,
  emptySettings,
  mapSettingsServerError,
  settingsChanges,
  validateSettings,
} from "./admin-settings";

const KEY = "public.profile_image_url";

describe("the profile photo setting", () => {
  it("is described as an image field of at most 200 characters", () => {
    const field = SETTING_FIELDS.find((candidate) => candidate.key === KEY);

    expect(field).toMatchObject({ kind: "image", maxLength: 200, multiline: false });
  });

  it("accepts an uploaded image of this site and an empty value", () => {
    expect(validateSettings({ ...emptySettings(), [KEY]: "/api/public/media/abc-123.png" })).toEqual({});
    expect(validateSettings({ ...emptySettings(), [KEY]: "" })).toEqual({});
  });

  it("rejects any other address, because the server would too", () => {
    for (const value of ["https://example.com/me.png", "javascript:alert(1)", "/api/public/media/a.svg", "me.png"]) {
      expect(validateSettings({ ...emptySettings(), [KEY]: value })[KEY], value).toBe("Choose an image from the library.");
    }
  });

  it("is sent when it changes and removed with an empty string", () => {
    const baseline = { ...emptySettings(), [KEY]: "/api/public/media/a.png" };

    expect(settingsChanges({ ...baseline, [KEY]: "/api/public/media/b.png" }, baseline)).toEqual({
      [KEY]: "/api/public/media/b.png",
    });
    expect(settingsChanges({ ...baseline, [KEY]: "" }, baseline)).toEqual({ [KEY]: "" });
  });

  it("turns the server's rejection into a message under the field", () => {
    const { fields, general } = mapSettingsServerError(
      new AdminApiError(400, `${KEY} must be an uploaded image from this site`),
    );

    expect(fields[KEY]).toBe("Choose an image from the library.");
    expect(general).toBeNull();
  });
});
