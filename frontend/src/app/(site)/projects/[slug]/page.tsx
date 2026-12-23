import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { getProject } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug).catch(() => null);
  return project ? { title: project.title, description: project.summary } : { title: "Project not found" };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) {
    notFound();
  }
  const github = httpsUrl(project.githubUrl);
  const demo = httpsUrl(project.demoUrl);

  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/projects" className="text-sm text-muted hover:text-foreground">
        ← All projects
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{project.title}</h1>
      <p className="mt-3 text-lg text-muted">{project.summary}</p>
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
        <div className="mt-5 flex gap-3">
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent">
              GitHub
            </a>
          )}
          {demo && (
            <a href={demo} target="_blank" rel="noopener noreferrer" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90">
              Live demo
            </a>
          )}
        </div>
      )}
      <div className="mt-8">
        <Markdown content={project.descriptionMarkdown} />
      </div>
    </article>
  );
}
