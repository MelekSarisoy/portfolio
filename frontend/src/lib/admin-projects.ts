import type { AdminApiError } from "@/lib/admin-http";
import { parseTags } from "@/lib/admin-posts";
import type { AdminProject } from "@/lib/admin-types";

// Proje formunun saf mantığı: tarayıcıdan bağımsız, birim testlerle kapsanır.

export type ProjectFormValues = {
  title: string;
  slug: string;
  summary: string;
  descriptionMarkdown: string;
  coverImageUrl: string;
  githubUrl: string;
  demoUrl: string;
  featured: boolean;
  /** Metin olarak tutulur: kullanıcı yazarken geçici olarak boş ya da geçersiz olabilir. */
  sortOrderText: string;
  published: boolean;
  /** Virgül ya da satır sonuyla ayrılmış teknolojiler. */
  technologiesText: string;
};

export type ProjectFormErrors = Partial<
  Record<
    | "title"
    | "slug"
    | "summary"
    | "descriptionMarkdown"
    | "coverImageUrl"
    | "githubUrl"
    | "demoUrl"
    | "sortOrder"
    | "technologies",
    string
  >
>;

export type ProjectRequestBody = {
  title: string;
  slug?: string;
  summary: string;
  descriptionMarkdown: string;
  coverImageUrl?: string;
  githubUrl?: string;
  demoUrl?: string;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  technologies: string[];
};

// Backend doğrulamasıyla aynı sınırlar.
export const PROJECT_LIMITS = {
  title: 300,
  slug: 200,
  summary: 1000,
  description: 100_000,
  url: 500,
  technologies: 15,
  technology: 50,
  sortOrderMax: 10_000,
} as const;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COVER = /^(https:\/\/\S+|\/[^/\s]\S*)$/;
const HTTPS_URL = /^https:\/\/\S+$/;
const SORT_ORDER = /^\d{1,5}$/;
const ERROR_KEYS: readonly string[] = [
  "title", "slug", "summary", "descriptionMarkdown", "coverImageUrl", "githubUrl", "demoUrl", "sortOrder", "technologies",
];

export function emptyProjectForm(): ProjectFormValues {
  return {
    title: "",
    slug: "",
    summary: "",
    descriptionMarkdown: "",
    coverImageUrl: "",
    githubUrl: "",
    demoUrl: "",
    featured: false,
    sortOrderText: "0",
    published: false,
    technologiesText: "",
  };
}

/** 0 ile 10000 arasında bir tam sayı ya da null. Baştaki ve sondaki boşluklar yok sayılır. */
export function parseSortOrder(text: string): number | null {
  const trimmed = text.trim();
  if (!SORT_ORDER.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  return value <= PROJECT_LIMITS.sortOrderMax ? value : null;
}

export function validateProjectForm(values: ProjectFormValues): ProjectFormErrors {
  const errors: ProjectFormErrors = {};

  const title = values.title.trim();
  if (!title) {
    errors.title = "Enter a title.";
  } else if (title.length > PROJECT_LIMITS.title) {
    errors.title = `The title can be at most ${PROJECT_LIMITS.title} characters.`;
  }

  const slug = values.slug.trim();
  if (slug && (slug.length > PROJECT_LIMITS.slug || !SLUG.test(slug))) {
    errors.slug = "Use lowercase letters, digits and single hyphens (for example: my-project), or leave it empty.";
  }

  const summary = values.summary.trim();
  if (!summary) {
    errors.summary = "Enter a short summary.";
  } else if (summary.length > PROJECT_LIMITS.summary) {
    errors.summary = `The summary can be at most ${PROJECT_LIMITS.summary} characters.`;
  }

  if (!values.descriptionMarkdown.trim()) {
    errors.descriptionMarkdown = "Write a description.";
  } else if (values.descriptionMarkdown.length > PROJECT_LIMITS.description) {
    errors.descriptionMarkdown = `The description can be at most ${PROJECT_LIMITS.description} characters.`;
  }

  const cover = values.coverImageUrl.trim();
  if (cover && (cover.length > PROJECT_LIMITS.url || !COVER.test(cover))) {
    errors.coverImageUrl = "Use an https:// address or a path that starts with a single /.";
  }

  for (const [field, raw] of [["githubUrl", values.githubUrl], ["demoUrl", values.demoUrl]] as const) {
    const url = raw.trim();
    if (url && (url.length > PROJECT_LIMITS.url || !HTTPS_URL.test(url))) {
      errors[field] = "Use an address that starts with https://";
    }
  }

  const technologies = parseTags(values.technologiesText);
  if (technologies.length > PROJECT_LIMITS.technologies) {
    errors.technologies = `Use at most ${PROJECT_LIMITS.technologies} technologies.`;
  } else if (technologies.some((item) => item.length > PROJECT_LIMITS.technology)) {
    errors.technologies = `Each technology can be at most ${PROJECT_LIMITS.technology} characters.`;
  }

  if (parseSortOrder(values.sortOrderText) === null) {
    errors.sortOrder = `Enter a whole number from 0 to ${PROJECT_LIMITS.sortOrderMax}.`;
  }
  return errors;
}

/** Doğrulanmış form değerlerinden API gövdesi. Boş isteğe bağlı alanlar gönderilmez (backend onları temizler). */
export function toProjectRequest(values: ProjectFormValues): ProjectRequestBody {
  const body: ProjectRequestBody = {
    title: values.title.trim(),
    summary: values.summary.trim(),
    descriptionMarkdown: values.descriptionMarkdown, // olduğu gibi: girintiler ve boş satırlar anlamlıdır
    featured: values.featured,
    sortOrder: parseSortOrder(values.sortOrderText) ?? 0,
    published: values.published,
    technologies: parseTags(values.technologiesText),
  };
  const slug = values.slug.trim();
  if (slug) {
    body.slug = slug;
  }
  const cover = values.coverImageUrl.trim();
  if (cover) {
    body.coverImageUrl = cover;
  }
  const github = values.githubUrl.trim();
  if (github) {
    body.githubUrl = github;
  }
  const demo = values.demoUrl.trim();
  if (demo) {
    body.demoUrl = demo;
  }
  return body;
}

export function formFromProject(project: AdminProject): ProjectFormValues {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    descriptionMarkdown: project.descriptionMarkdown,
    coverImageUrl: project.coverImageUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    featured: project.featured,
    sortOrderText: String(project.sortOrder),
    published: project.published,
    technologiesText: project.technologies.join(", "),
  };
}

export function projectFormsEqual(a: ProjectFormValues, b: ProjectFormValues): boolean {
  return (Object.keys(a) as (keyof ProjectFormValues)[]).every((key) => a[key] === b[key]);
}

/** Sunucu hatasını form alanlarına ve genel bir mesaja ayırır. */
export function mapProjectServerErrors(error: AdminApiError): { fields: ProjectFormErrors; general: string | null } {
  const fields: ProjectFormErrors = {};
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = key.startsWith("technologies") ? "technologies" : key;
    if (ERROR_KEYS.includes(field)) {
      const typed = field as keyof ProjectFormErrors;
      fields[typed] = fields[typed] ?? message;
    }
  }
  if (error.status === 409) {
    fields.slug = "This address is already used by another project. Choose a different one.";
  }
  if (Object.keys(fields).length > 0) {
    return { fields, general: null };
  }
  if (error.status === 404) {
    return { fields, general: "This project no longer exists." };
  }
  if (error.status === 400 && error.detail) {
    return { fields, general: error.detail };
  }
  return { fields, general: "The project could not be saved. Please try again." };
}
