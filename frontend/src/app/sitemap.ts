import type { MetadataRoute } from "next";
import { getAllPosts, getProjects } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

// Backend verisi istek anında alınır (build sırasında backend olmayabilir).
export const dynamic = "force-dynamic";

const PAGES = ["", "/projects", "/blog", "/about", "/contact", "/privacy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = PAGES.map((path) => ({ url: `${SITE_URL}${path}` }));

  const [posts, projects] = await Promise.all([
    getAllPosts().catch(() => []),
    getProjects().catch(() => []),
  ]);

  for (const post of posts) {
    entries.push({
      url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
      lastModified: new Date(post.publishedAt),
    });
  }
  for (const project of projects) {
    entries.push({ url: `${SITE_URL}/projects/${encodeURIComponent(project.slug)}` });
  }
  return entries;
}
