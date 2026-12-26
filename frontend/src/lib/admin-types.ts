export type MessageStatus = "NEW" | "READ" | "ARCHIVED";

export type AdminMessage = {
  id: number;
  name: string;
  email: string;
  body: string;
  status: MessageStatus;
  createdAt: string;
};

export type PageResponse<T> = {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type PostStatus = "DRAFT" | "PUBLISHED";
export type PostVisibility = "DRAFT" | "SCHEDULED" | "LIVE";
export type TagSummary = { slug: string; name: string };

export type AdminPost = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  coverImageUrl: string | null;
  status: PostStatus;
  visibility: PostVisibility;
  publishedAt: string | null;
  language: string;
  readingMinutes: number;
  tags: TagSummary[];
  createdAt: string;
  updatedAt: string;
};

export type AdminProject = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  descriptionMarkdown: string;
  coverImageUrl: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  technologies: string[];
  createdAt: string;
  updatedAt: string;
};

export type SettingView = {
  key: string;
  kind: "TEXT" | "URL" | "MEDIA";
  maxLength: number;
  multiline: boolean;
  value: string | null;
};

export type MediaKind = "IMAGE" | "CV";

export type AdminMedia = {
  id: number;
  kind: MediaKind;
  url: string | null;
  contentType: string;
  sizeBytes: number;
  active: boolean;
  createdAt: string;
};
