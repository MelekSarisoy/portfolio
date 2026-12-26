import { describe, expect, it } from "vitest";
import { AdminApiError } from "./admin-http";
import {
  SETTING_FIELDS,
  SETTING_KEYS,
  emptySettings,
  mapSettingsServerError,
  settingsChanges,
  settingsFromViews,
  validateSettings,
  type SettingKey,
} from "./admin-settings";
import type { SettingView } from "./admin-types";

const view = (key: string, value: string | null): SettingView => ({
  key,
  kind: "TEXT",
  maxLength: 100,
  multiline: false,
  value,
});

describe("settingsFromViews", () => {
  it("maps known keys, turns missing values into empty strings and ignores unknown keys", () => {
    const form = settingsFromViews([
      view("public.site_title", "Melek"),
      view("public.tagline", null),
      view("internal.secret", "gizli"),
    ]);

    expect(form["public.site_title"]).toBe("Melek");
    expect(form["public.tagline"]).toBe("");
    expect(form["public.about_markdown"]).toBe("");
    expect(Object.keys(form).sort()).toEqual([...SETTING_KEYS].sort());
  });
});

describe("validateSettings", () => {
  it("accepts empty and valid values", () => {
    expect(validateSettings(emptySettings())).toEqual({});
    const valid = {
      ...emptySettings(),
      "public.site_title": "Melek Sarısoy",
      "public.github_url": "https://github.com/MelekSarisoy",
      "public.about_markdown": "# Merhaba\n\nSatır",
    };

    expect(validateSettings(valid)).toEqual({});
  });

  it("limits the length per setting, measured after trimming", () => {
    const limits: [SettingKey, number][] = [
      ["public.site_title", 100],
      ["public.tagline", 200],
      ["public.seo_description", 300],
      ["public.about_markdown", 20_000],
    ];
    for (const [key, max] of limits) {
      expect(validateSettings({ ...emptySettings(), [key]: "a".repeat(max) })[key], key).toBeUndefined();
      expect(validateSettings({ ...emptySettings(), [key]: "a".repeat(max + 1) })[key], key).toBeDefined();
    }
    const padded = { ...emptySettings(), "public.site_title": `  ${"a".repeat(100)}  ` };

    expect(validateSettings(padded)["public.site_title"]).toBeUndefined();
  });

  it("rejects control characters, allowing line breaks only in the about text", () => {
    expect(validateSettings({ ...emptySettings(), "public.site_title": "iki\nsatır" })["public.site_title"]).toBeDefined();
    expect(validateSettings({ ...emptySettings(), "public.tagline": "a\u0000b" })["public.tagline"]).toBeDefined();
    expect(validateSettings({ ...emptySettings(), "public.tagline": "a\u0085b" })["public.tagline"]).toBeDefined();
    const about = "public.about_markdown";

    expect(validateSettings({ ...emptySettings(), [about]: "a\n\tb\r\nc" })[about]).toBeUndefined();
    expect(validateSettings({ ...emptySettings(), [about]: "a\u0000b" })[about]).toBeDefined();
  });

  it("requires https for the link settings", () => {
    for (const key of ["public.github_url", "public.linkedin_url"] as const) {
      for (const good of ["", "https://github.com/x"]) {
        expect(validateSettings({ ...emptySettings(), [key]: good })[key], good).toBeUndefined();
      }
      const bad = ["http://x.com", "javascript:alert(1)", "github.com/x", "https://exa mple.com", "ftp://x.y"];
      for (const value of bad) {
        expect(validateSettings({ ...emptySettings(), [key]: value })[key], value).toBeDefined();
      }
    }
  });
});

describe("settingsChanges", () => {
  it("returns only the changed settings, trimmed, using an empty string to remove one", () => {
    const baseline = { ...emptySettings(), "public.site_title": "Eski", "public.tagline": "Slogan" };
    const current = { ...baseline, "public.site_title": "  Yeni  ", "public.tagline": "  " };

    expect(settingsChanges(current, baseline)).toEqual({ "public.site_title": "Yeni", "public.tagline": "" });
  });

  it("ignores differences that are only surrounding whitespace", () => {
    const baseline = { ...emptySettings(), "public.site_title": "Eski" };

    expect(settingsChanges({ ...baseline, "public.site_title": "  Eski \n" }, baseline)).toEqual({});
    expect(settingsChanges(baseline, baseline)).toEqual({});
  });
});

describe("mapSettingsServerError", () => {
  it("attaches known validation failures to the setting they name", () => {
    const tooLong = mapSettingsServerError(new AdminApiError(400, "Value too long for public.site_title"));
    const invalid = mapSettingsServerError(new AdminApiError(400, "Invalid characters in public.tagline"));
    const notHttps = mapSettingsServerError(new AdminApiError(400, "public.github_url must be an https:// address"));

    expect(tooLong.fields["public.site_title"]).toContain("at most 100");
    expect(invalid.fields["public.tagline"]).toContain("not allowed");
    expect(notHttps.fields["public.github_url"]).toContain("https://");
    expect(tooLong.general).toBeNull();
  });

  it("falls back to general messages", () => {
    expect(mapSettingsServerError(new AdminApiError(400, "Unknown setting")).general).toContain("does not recognise");
    expect(mapSettingsServerError(new AdminApiError(500)).general).toContain("could not be saved");
    expect(mapSettingsServerError(new AdminApiError(400, "Validation failed")).general).toContain("could not be saved");
  });
});

describe("SETTING_FIELDS", () => {
  it("describes every key exactly once with the same limits as the backend", () => {
    expect(SETTING_FIELDS.map((field) => field.key)).toEqual([...SETTING_KEYS]);
    expect(SETTING_FIELDS.map((field) => field.maxLength)).toEqual([100, 200, 300, 20_000, 500, 500, 500, 200]);
    expect(SETTING_FIELDS.filter((field) => field.multiline).map((field) => field.key)).toEqual([
      "public.about_markdown",
    ]);
    expect(SETTING_FIELDS.filter((field) => field.kind === "url").map((field) => field.key)).toEqual([
      "public.github_url",
      "public.linkedin_url",
      "public.medium_url",
    ]);
  });
});
