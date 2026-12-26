import Link from "next/link";
import type { ProjectSummary } from "@/lib/api";
import { httpsUrl, safeImageUrl } from "@/lib/format";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const github = httpsUrl(project.githubUrl);
  const demo = httpsUrl(project.demoUrl);
  const cover = safeImageUrl(project.coverImageUrl);

  return (
    <article className="card-lift flex flex-col overflow-hidden rounded-xl border border-border bg-surface">
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" className="aspect-video w-full object-cover" />
      ) : (
        <div aria-hidden="true" className="accent-bar h-1" />
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-tight">
          <Link href={`/projects/${project.slug}`} className="hover:text-accent">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 text-muted">{project.summary}</p>
        {project.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">
            {project.technologies.map((tech) => (
              <li key={tech} className="rounded-full border border-border px-2.5 py-0.5 font-mono text-xs text-muted">
                {tech}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 text-sm">
          <Link href={`/projects/${project.slug}`} className="font-medium text-accent hover:underline">
            Read more →
          </Link>
          {github && (
            <a
              href={github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-foreground"
              aria-label={`${project.title} on GitHub`}
            >
              GitHub ↗
            </a>
          )}
          {demo && (
            <a
              href={demo}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-foreground"
              aria-label={`${project.title} live demo`}
            >
              Live demo ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
