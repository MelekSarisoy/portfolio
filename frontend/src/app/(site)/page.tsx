import Link from "next/link";
import { CvLink } from "@/components/CvLink";
import { MediumPostItem } from "@/components/MediumPostItem";
import { Monogram } from "@/components/Monogram";
import { PostItem } from "@/components/PostItem";
import { ProjectCard } from "@/components/ProjectCard";
import { getPosts, getProjects, getSettingsSafe, type Page, type PostSummary, type ProjectSummary } from "@/lib/api";
import { collectTechnologies, httpsUrl } from "@/lib/format";
import { getMedium } from "@/lib/medium-feed";
import { latestWriting } from "@/lib/writing";

// Backend verisi build sırasında değil, istek anında (60 sn önbellekle) alınır.
export const dynamic = "force-dynamic";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

const SECONDARY_BUTTON =
  "rounded-md border border-border bg-background/60 px-4 py-2 text-sm font-medium hover:border-accent";
const TEXT_LINK = "text-sm text-muted hover:text-foreground";

export default async function Home() {
  const [settings, projects, postsPage, mediumFeed] = await Promise.all([
    getSettingsSafe(),
    safe<ProjectSummary[]>(getProjects({ featured: true }), []),
    safe<Page<PostSummary> | null>(getPosts({ size: 3 }), null),
    getMedium(),
  ]);
  const writing = latestWriting(postsPage?.items ?? [], mediumFeed?.posts ?? [], 3);
  const title = settings["public.site_title"];
  const tagline = settings["public.tagline"];
  const github = httpsUrl(settings["public.github_url"]);
  const linkedin = httpsUrl(settings["public.linkedin_url"]);
  const medium = httpsUrl(settings["public.medium_url"]);
  const technologies = collectTechnologies(projects);

  return (
    <>
      <section aria-labelledby="intro" className="relative overflow-hidden rounded-2xl border border-border">
        <div aria-hidden="true" className="bg-hero absolute inset-0" />
        <div aria-hidden="true" className="bg-grid absolute inset-0" />
        <div className="relative px-6 py-14 sm:px-12 sm:py-20">
          <div className="flex flex-col gap-10 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-accent">Hello, I&apos;m</p>
              <h1
                id="intro"
                className="text-gradient mt-2 pb-1 text-5xl font-semibold tracking-tight sm:text-6xl"
              >
                {title ?? "Portfolio"}
              </h1>
              {tagline && <p className="mt-4 text-lg text-muted sm:text-xl">{tagline}</p>}
              {!title && (
                <p className="mt-4 text-muted">Content is temporarily unavailable. Please try again shortly.</p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/projects"
                  className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
                >
                  View projects
                </Link>
                <CvLink variant="secondary" />
                <Link href="/contact" className={SECONDARY_BUTTON}>
                  Get in touch
                </Link>
              </div>

              {(github || linkedin || medium) && (
                <ul className="mt-6 flex gap-5">
                  {github && (
                    <li>
                      <a href={github} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                        GitHub ↗
                      </a>
                    </li>
                  )}
                  {linkedin && (
                    <li>
                      <a href={linkedin} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                        LinkedIn ↗
                      </a>
                    </li>
                  )}
                  {medium && (
                    <li>
                      <a href={medium} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                        Medium ↗
                      </a>
                    </li>
                  )}
                </ul>
              )}
            </div>
            <Monogram name={title ?? "Portfolio"} size="lg" imageUrl={settings["public.profile_image_url"]} />
          </div>
        </div>
      </section>

      {technologies.length > 0 && (
        <section aria-label="Technologies" className="mt-10">
          <p className="text-sm font-medium text-muted">Technologies in my projects</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <li key={technology} className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs">
                {technology}
              </li>
            ))}
          </ul>
        </section>
      )}

      {projects.length > 0 && (
        <section aria-labelledby="featured" className="mt-16">
          <div className="mb-5 flex items-baseline justify-between gap-4">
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

      {writing.length > 0 && (
        <section aria-labelledby="latest" className="mt-16">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 id="latest" className="text-2xl font-semibold tracking-tight">
              Latest writing
            </h2>
            <Link href="/blog" className="text-sm text-accent hover:underline">
              All posts →
            </Link>
          </div>
          <div className="grid gap-4">
            {writing.map((item) =>
              item.kind === "medium" ? (
                <MediumPostItem key={item.post.href} post={item.post} />
              ) : (
                <PostItem key={item.post.slug} post={item.post} />
              ),
            )}
          </div>
        </section>
      )}

      <section
        aria-labelledby="cta"
        className="relative mt-16 overflow-hidden rounded-2xl border border-border bg-surface p-8 sm:p-12"
      >
        <div aria-hidden="true" className="bg-hero absolute inset-0" />
        <div className="relative">
          <h2 id="cta" className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Have a project or an opportunity in mind?
          </h2>
          <p className="mt-2 max-w-xl text-muted">Send me a message and I will get back to you.</p>
          <Link
            href="/contact"
            className="mt-6 inline-block rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
          >
            Get in touch
          </Link>
        </div>
      </section>
    </>
  );
}
