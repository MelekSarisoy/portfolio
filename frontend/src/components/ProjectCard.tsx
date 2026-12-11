import Link from "next/link";
import type { ProjectSummary } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const github = httpsUrl(project.githubUrl);
  const demo = httpsUrl(project.demoUrl);

  return (
    <article className="flex flex-col rounded-lg border border-border bg-surface p-5 transition-colors hover:border-accent">
      <h3 className="text-lg font-medium">
        <Link href={`/projects/${project.slug}`} className="hover:text-accent">
          {project.title}
        </Link>
      </h3>
      <p className="mt-2 text-muted">{project.summary}</p>
      {project.technologies.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">
          {project.technologies.map((tech) => (
            <li key={tech} className="rounded border border-border px-2 py-0.5 font-mono text-xs text-muted">
              {tech}
            </li>
          ))}
        </ul>
      )}
      {(github || demo) && (
        <div className="mt-4 flex gap-4 text-sm">
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline" aria-label={`${project.title} on GitHub`}>
              GitHub
            </a>
          )}
          {demo && (
            <a href={demo} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline" aria-label={`${project.title} live demo`}>
              Live demo
            </a>
          )}
        </div>
      )}
    </article>
  );
}
