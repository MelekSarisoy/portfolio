import type { AdminApiError } from "@/lib/admin-http";
import type { AdminPost, PostStatus } from "@/lib/admin-types";

// Blog yazısı formunun saf mantığı: tarayıcıdan bağımsız, birim testlerle kapsanır.

export type PostFormValues = {
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  coverImageUrl: string;
  language: string;
  status: PostStatus;
  /** datetime-local alanının değeri ("YYYY-MM-DDTHH:mm", yerel saat). Boş olabilir. */
  publishedAtLocal: string;
  /** Virgül ya da satır sonuyla ayrılmış etiketler. */
  tagsText: string;
};

export type FormErrors = Partial<
  Record<"title" | "slug" | "summary" | "contentMarkdown" | "coverImageUrl" | "language" | "tags" | "publishedAt", string>
>;

export type PostRequestBody = {
  title: string;
  slug?: string;
  summary: string;
  contentMarkdown: string;
  coverImageUrl?: string;
  language: string;
  status: PostStatus;
  publishedAt?: string;
  tags: string[];
};

// Backend doğrulamasıyla aynı sınırlar.
export const LIMITS = { title: 300, slug: 200, summary: 1000, content: 200_000, cover: 500, tags: 10, tag: 50 } as const;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COVER = /^(https:\/\/\S+|\/[^/\s]\S*)$/;
const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const FIELD_KEYS: readonly string[] = [
  "title", "slug", "summary", "contentMarkdown", "coverImageUrl", "language", "tags", "publishedAt",
];

export function emptyPostForm(): PostFormValues {
  return {
    title: "",
    slug: "",
    summary: "",
    contentMarkdown: "",
    coverImageUrl: "",
    language: "tr",
    status: "DRAFT",
    publishedAtLocal: "",
    tagsText: "",
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** ISO anını datetime-local alanının biçimine çevirir. offsetMinutes, Date.getTimezoneOffset() anlamındadır. */
export function toLocalInputValue(iso: string, offsetMinutes?: number): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const offset = offsetMinutes ?? date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return (
    `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}` +
    `T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`
  );
}

/** datetime-local değerini UTC ISO anına çevirir. Geçersiz ya da imkânsız tarihte null döner. */
export function fromLocalInputValue(value: string, offsetMinutes?: number): string | null {
  const match = LOCAL_INPUT.exec(value.trim());
  if (!match) {
    return null;
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(asUtc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute
  ) {
    return null; // örneğin 31 Şubat ya da 24:00
  }
  const offset = offsetMinutes ?? new Date(year, month - 1, day, hour, minute).getTimezoneOffset();
  return new Date(asUtc + offset * 60_000).toISOString();
}

/** Etiketleri ayırır, boşlukları düzeltir, büyük/küçük harf farkını yok sayarak tekilleştirir (ilkini korur). */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of text.split(/[,\n]/)) {
    const tag = raw.trim().replace(/\s+/g, " ");
    const key = tag.toLowerCase();
    if (tag === "" || seen.has(key)) {
      continue;
    }
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

export function tagsToText(tags: { name: string }[]): string {
  return tags.map((tag) => tag.name).join(", ");
}

/** Backend ile aynı hesap: dakikada 200 kelime, en az 1 dakika. */
export function estimateReadingMinutes(content: string): number {
  const trimmed = content.trim();
  const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function validatePostForm(values: PostFormValues): FormErrors {
  const errors: FormErrors = {};

  const title = values.title.trim();
  if (!title) {
    errors.title = "Enter a title.";
  } else if (title.length > LIMITS.title) {
    errors.title = `The title can be at most ${LIMITS.title} characters.`;
  }

  const slug = values.slug.trim();
  if (slug && (slug.length > LIMITS.slug || !SLUG.test(slug))) {
    errors.slug = "Use lowercase letters, digits and single hyphens (for example: my-first-post), or leave it empty.";
  }

  const summary = values.summary.trim();
  if (!summary) {
    errors.summary = "Enter a short summary.";
  } else if (summary.length > LIMITS.summary) {
    errors.summary = `The summary can be at most ${LIMITS.summary} characters.`;
  }

  if (!values.contentMarkdown.trim()) {
    errors.contentMarkdown = "Write some content.";
  } else if (values.contentMarkdown.length > LIMITS.content) {
    errors.contentMarkdown = `The content can be at most ${LIMITS.content} characters.`;
  }

  const cover = values.coverImageUrl.trim();
  if (cover && (cover.length > LIMITS.cover || !COVER.test(cover))) {
    errors.coverImageUrl = "Use an https:// address or a path that starts with a single /.";
  }

  const tags = parseTags(values.tagsText);
  if (tags.length > LIMITS.tags) {
    errors.tags = `Use at most ${LIMITS.tags} tags.`;
  } else if (tags.some((tag) => tag.length > LIMITS.tag)) {
    errors.tags = `Each tag can be at most ${LIMITS.tag} characters.`;
  }

  if (!/^[a-z]{2}$/.test(values.language)) {
    errors.language = "Choose a language.";
  }

  if (
    values.status === "PUBLISHED" &&
    values.publishedAtLocal.trim() &&
    fromLocalInputValue(values.publishedAtLocal) === null
  ) {
    errors.publishedAt = "Enter a valid date and time.";
  }
  return errors;
}

/** Doğrulanmış form değerlerinden API gövdesi. Boş isteğe bağlı alanlar gönderilmez. */
export function toPostRequest(values: PostFormValues): PostRequestBody {
  const body: PostRequestBody = {
    title: values.title.trim(),
    summary: values.summary.trim(),
    contentMarkdown: values.contentMarkdown, // olduğu gibi: girintiler ve boş satırlar anlamlıdır
    language: values.language,
    status: values.status,
    tags: parseTags(values.tagsText),
  };
  const slug = values.slug.trim();
  if (slug) {
    body.slug = slug;
  }
  const cover = values.coverImageUrl.trim();
  if (cover) {
    body.coverImageUrl = cover;
  }
  if (values.status === "PUBLISHED" && values.publishedAtLocal.trim()) {
    const publishedAt = fromLocalInputValue(values.publishedAtLocal);
    if (publishedAt) {
      body.publishedAt = publishedAt;
    }
  }
  return body;
}

export function formFromPost(post: AdminPost): PostFormValues {
  return {
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    contentMarkdown: post.contentMarkdown,
    coverImageUrl: post.coverImageUrl ?? "",
    language: post.language,
    status: post.status,
    publishedAtLocal: post.status === "PUBLISHED" && post.publishedAt ? toLocalInputValue(post.publishedAt) : "",
    tagsText: tagsToText(post.tags),
  };
}

export function formsEqual(a: PostFormValues, b: PostFormValues): boolean {
  return (Object.keys(a) as (keyof PostFormValues)[]).every((key) => a[key] === b[key]);
}

/** Durum ve tarihe göre yazının ne zaman görüneceğini anlatan kısa not. */
export function visibilityHint(status: PostStatus, publishedAtLocal: string, now: number = Date.now()): string {
  if (status === "DRAFT") {
    return "Draft: only you can see it in the admin panel.";
  }
  if (!publishedAtLocal.trim()) {
    return "Live: visitors can read it as soon as you save. Leave the date empty to publish now (or keep the current date).";
  }
  const instant = fromLocalInputValue(publishedAtLocal);
  if (instant === null) {
    return "Enter a valid date and time.";
  }
  return new Date(instant).getTime() > now
    ? "Scheduled: it appears on the site at the chosen time."
    : "Live: the chosen time has already passed, so visitors can read it as soon as you save.";
}

/** Sunucu hatasını form alanlarına ve genel bir mesaja ayırır. */
export function mapServerErrors(error: AdminApiError): { fields: FormErrors; general: string | null } {
  const fields: FormErrors = {};
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = key.startsWith("tags") ? "tags" : key;
    if (FIELD_KEYS.includes(field)) {
      const typed = field as keyof FormErrors;
      fields[typed] = fields[typed] ?? message;
    }
  }
  if (error.status === 409) {
    fields.slug = "This address is already used by another post. Choose a different one.";
  }
  if (Object.keys(fields).length > 0) {
    return { fields, general: null };
  }
  if (error.status === 404) {
    return { fields, general: "This post no longer exists." };
  }
  if (error.status === 400 && error.detail) {
    return { fields, general: error.detail };
  }
  return { fields, general: "The post could not be saved. Please try again." };
}
