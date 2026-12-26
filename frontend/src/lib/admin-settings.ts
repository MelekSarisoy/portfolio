import type { AdminApiError } from "@/lib/admin-http";
import type { SettingView } from "@/lib/admin-types";
import { isSiteMediaPath } from "@/lib/format";

// Site ayarları formunun saf mantığı: tarayıcıdan bağımsız, birim testlerle kapsanır.

export const SETTING_KEYS = [
  "public.site_title",
  "public.tagline",
  "public.seo_description",
  "public.about_markdown",
  "public.github_url",
  "public.linkedin_url",
  "public.medium_url",
  "public.profile_image_url",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];
export type SettingsFormValues = Record<SettingKey, string>;
export type SettingsErrors = Partial<Record<SettingKey, string>>;

export type SettingField = {
  key: SettingKey;
  label: string;
  hint: string;
  maxLength: number;
  kind: "text" | "url" | "image";
  multiline: boolean;
};

// Backend'deki SettingKey listesiyle aynı sınırlar.
export const SETTING_FIELDS: readonly SettingField[] = [
  {
    key: "public.site_title",
    label: "Site title",
    hint: "Shown in the header, the footer and the browser tab.",
    maxLength: 100,
    kind: "text",
    multiline: false,
  },
  {
    key: "public.tagline",
    label: "Tagline",
    hint: "One line under your name on the home page.",
    maxLength: 200,
    kind: "text",
    multiline: false,
  },
  {
    key: "public.seo_description",
    label: "Search description",
    hint: "Shown by search engines and when a link to the site is shared.",
    maxLength: 300,
    kind: "text",
    multiline: false,
  },
  {
    key: "public.about_markdown",
    label: "About page (Markdown)",
    hint: "The text of the About page. Headings, lists, links and code blocks are supported.",
    maxLength: 20_000,
    kind: "text",
    multiline: true,
  },
  {
    key: "public.github_url",
    label: "GitHub address",
    hint: "Must start with https://",
    maxLength: 500,
    kind: "url",
    multiline: false,
  },
  {
    key: "public.linkedin_url",
    label: "LinkedIn address",
    hint: "Must start with https://",
    maxLength: 500,
    kind: "url",
    multiline: false,
  },
  {
    key: "public.medium_url",
    label: "Medium address",
    hint: "Your Medium profile, for example https://medium.com/@name. Must start with https://",
    maxLength: 500,
    kind: "url",
    multiline: false,
  },
  {
    key: "public.profile_image_url",
    label: "Profile photo",
    hint: "Shown instead of your initials. Upload the photo on the Media page first, then choose it here. A square photo works best.",
    maxLength: 200,
    kind: "image",
    multiline: false,
  },
];

const HTTPS_URL = /^https:\/\/\S+$/;

export function emptySettings(): SettingsFormValues {
  return {
    "public.site_title": "",
    "public.tagline": "",
    "public.seo_description": "",
    "public.about_markdown": "",
    "public.github_url": "",
    "public.linkedin_url": "",
    "public.medium_url": "",
    "public.profile_image_url": "",
  };
}

/** Sunucudaki ayar listesinden form değerleri. Bilinmeyen anahtarlar yok sayılır, olmayan ayar boş olur. */
export function settingsFromViews(views: SettingView[]): SettingsFormValues {
  const result = emptySettings();
  const known: readonly string[] = SETTING_KEYS;
  for (const view of views) {
    if (known.includes(view.key)) {
      result[view.key as SettingKey] = view.value ?? "";
    }
  }
  return result;
}

/** Backend ile aynı kural: ISO kontrol karakterleri (0-31 ve 127-159). Satır sonları yalnızca izin verilen alanda serbest. */
function hasForbiddenControlCharacter(value: string, allowLineBreaks: boolean): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    const isControl = code <= 0x1f || (code >= 0x7f && code <= 0x9f);
    const isLineBreak = code === 0x0a || code === 0x0d || code === 0x09;
    if (isControl && !(allowLineBreaks && isLineBreak)) {
      return true;
    }
  }
  return false;
}

export function validateSettings(values: SettingsFormValues): SettingsErrors {
  const errors: SettingsErrors = {};
  for (const field of SETTING_FIELDS) {
    const value = values[field.key].trim(); // sunucu da kırpıp öyle ölçer
    if (value === "") {
      continue; // boş değer, ayarı siler
    }
    if (value.length > field.maxLength) {
      errors[field.key] = `This value is too long (at most ${field.maxLength} characters).`;
    } else if (hasForbiddenControlCharacter(value, field.multiline)) {
      errors[field.key] = "This value contains characters that are not allowed.";
    } else if (field.kind === "url" && !HTTPS_URL.test(value)) {
      errors[field.key] = "Use an address that starts with https://";
    } else if (field.kind === "image" && !isSiteMediaPath(value)) {
      errors[field.key] = "Choose an image from the library.";
    }
  }
  return errors;
}

/** Yalnızca değişen ayarlar (kırpılmış hâliyle). Boş metin, o ayarı silmek demektir. */
export function settingsChanges(current: SettingsFormValues, baseline: SettingsFormValues): Record<string, string> {
  const changes: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    const next = current[key].trim();
    if (next !== baseline[key].trim()) {
      changes[key] = next;
    }
  }
  return changes;
}

/** Sunucu hatasını, adı geçen ayarın altına ya da genel bir mesaja ayırır. */
export function mapSettingsServerError(error: AdminApiError): { fields: SettingsErrors; general: string | null } {
  const detail = error.detail ?? "";
  if (error.status === 400) {
    const field = SETTING_FIELDS.find((candidate) => detail.includes(candidate.key));
    if (field) {
      let message = "This value is not accepted.";
      if (/too long/i.test(detail)) {
        message = `This value is too long (at most ${field.maxLength} characters).`;
      } else if (/invalid characters/i.test(detail)) {
        message = "This value contains characters that are not allowed.";
      } else if (/uploaded image/i.test(detail)) {
        message = "Choose an image from the library.";
      } else if (/https/i.test(detail)) {
        message = "Use an address that starts with https://";
      }
      return { fields: { [field.key]: message }, general: null };
    }
    if (/unknown setting/i.test(detail)) {
      return {
        fields: {},
        general: "The server does not recognise one of the settings. Reload the page and try again.",
      };
    }
  }
  return { fields: {}, general: "The settings could not be saved. Please try again." };
}
