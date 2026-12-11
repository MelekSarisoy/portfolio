import Link from "next/link";
import { PostItem } from "@/components/PostItem";
import { ProjectCard } from "@/components/ProjectCard";
import { getPosts, getProjects, getSettingsSafe, type Page, type PostSummary, type ProjectSummary } from "@/lib/api";

// Backend verisi build sırasında değil, istek anında (60 sn önbellekle) alınır.
export const dynamic = "force-dynamic";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

export default async function Home() {
  const [settings, projects, postsPage] = await Promise.all([
    getSettingsSafe(),
    safe<ProjectSummary[]>(getProjects({ featured: true }), []),
    safe<Page<PostSummary> | null>(getPosts({ size: 3 }), null),
  ]);
  const posts = postsPage?.items ?? [];
  const title = settings["public.site_title"];
  const tagline = settings["public.tagline"];

  return (
    <>
      <section aria-labelledby="intro" className="pb-12">
        <h1 id="intro" className="text-4xl font-semibold tracking-tight sm:text-5xl">
          {title ?? "Portfolio"}
        </h1>
        {tagline && <p className="mt-4 max-w-2xl text-lg text-muted">{tagline}</p>}
        {!title && <p className="mt-4 text-muted">Content is temporarily unavailable. Please try again shortly.</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/projects"
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
          >
            View projects
          </Link>
          <a
            href="/api/public/cv"
            target="_blank"
            rel="noopener"
            className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent"
          >
            View CV
          </a>
          <Link href="/contact" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent">
            Get in touch
          </Link>
        </div>
      </section>

      {projects.length > 0 && (
        <section aria-labelledby="featured" className="pb-12">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="featured" className="text-2xl font-semibold tracking-tight">
              Featured projects
            </h2>
            <Link href="/projects" className="text-sm text-accent hover:underline">
              All projects →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section aria-labelledby="latest">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="latest" className="text-2xl font-semibold tracking-tight">
              Latest posts
            </h2>
            <Link href="/blog" className="text-sm text-accent hover:underline">
              All posts →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {posts.map((post) => (
              <PostItem key={post.slug} post={post} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
