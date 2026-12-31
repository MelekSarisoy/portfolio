import "server-only";

const BASE_URL = process.env.BACKEND_URL ?? "http://localhost:8080";
const DEFAULT_REVALIDATE_SECONDS = 60;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    path: string,
  ) {
    super(`API ${status} for ${path}`);
  }
}

export type TagSummary = { slug: string; name: string };
export type TagWithCount = TagSummary & { postCount: number };

export type PostSummary = {
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string | null;
  publishedAt: string;
  language: string;
  readingMinutes: number;
  tags: TagSummary[];
};

export type PostDetail = PostSummary & { contentMarkdown: string };

export type ProjectSummary = {
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  technologies: string[];
};

export type ProjectDetail = ProjectSummary & { descriptionMarkdown: string };

export type Page<T> = {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type SiteSettings = Record<string, string>;

async function request(path: string, revalidate: number): Promise<Response> {
  return fetch(`${BASE_URL}/api/public${path}`, {
    headers: { Accept: "application/json" },
    // Backend yanıt vermezse sayfa beklemesin (derleme ve ziyaretçi için): 5 saniyede vazgeç.
    signal: AbortSignal.timeout(5000),
    next: { revalidate },
  });
}

async function get<T>(path: string, revalidate = DEFAULT_REVALIDATE_SECONDS): Promise<T> {
  const response = await request(path, revalidate);
  if (!response.ok) {
    throw new ApiError(response.status, path);
  }
  return (await response.json()) as T;
}

/** 404 ise null döner, diğer hatalarda fırlatır. */
async function getOrNull<T>(path: string): Promise<T | null> {
  const response = await request(path, DEFAULT_REVALIDATE_SECONDS);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new ApiError(response.status, path);
  }
  return (await response.json()) as T;
}

export function getSettings(): Promise<SiteSettings> {
  return get("/settings");
}

export function getPosts(options: { page?: number; size?: number; tag?: string } = {}): Promise<Page<PostSummary>> {
  const params = new URLSearchParams({
    page: String(options.page ?? 0),
    size: String(options.size ?? 10),
  });
  if (options.tag) {
    params.set("tag", options.tag);
  }
  return get(`/posts?${params}`);
}

export function getPost(slug: string): Promise<PostDetail | null> {
  return getOrNull(`/posts/${encodeURIComponent(slug)}`);
}

export function getTags(): Promise<TagWithCount[]> {
  return get("/tags");
}

export function getProjects(options: { featured?: boolean } = {}): Promise<ProjectSummary[]> {
  return get(`/projects?featured=${options.featured ? "true" : "false"}`);
}

export function getProject(slug: string): Promise<ProjectDetail | null> {
  return getOrNull(`/projects/${encodeURIComponent(slug)}`);
}

/** Backend'e ulaşılamazsa boş döner. Üst menü ve alt bilgi gibi her sayfada olan yerler için. */
export async function getSettingsSafe(): Promise<SiteSettings> {
  try {
    return await getSettings();
  } catch {
    return {};
  }
}

/** Yayındaki tüm yazılar (sitemap için). En fazla 20 sayfa x 50 yazı. */
export async function getAllPosts(): Promise<PostSummary[]> {
  const posts: PostSummary[] = [];
  for (let page = 0; page < 20; page++) {
    const result = await getPosts({ page, size: 50 });
    posts.push(...result.items);
    if (page + 1 >= result.totalPages) {
      break;
    }
  }
  return posts;
}

/** Yüklü ve aktif bir CV var mı? Backend'e ulaşılamazsa false (bağlantı gizlenir). */
export async function getCvAvailable(): Promise<boolean> {
  try {
    const status = await get<{ available: boolean }>("/cv/status");
    return status.available === true;
  } catch {
    return false;
  }
}
