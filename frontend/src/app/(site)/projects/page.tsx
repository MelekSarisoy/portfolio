import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ProjectCard } from "@/components/ProjectCard";
import { getProjects, type ProjectSummary } from "@/lib/api";

export const metadata: Metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  let projects: ProjectSummary[] | null;
  try {
    projects = await getProjects();
  } catch {
    projects = null;
  }

  return (
    <>
      <PageHeader eyebrow="Work" title="Projects" description="Things I have built, with the technologies behind them." />
      {projects === null && <p className="mt-6 text-muted">Projects are temporarily unavailable. Please try again shortly.</p>}
      {projects !== null && projects.length === 0 && <p className="mt-6 text-muted">No projects yet.</p>}
      {projects !== null && projects.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      )}
    </>
  );
}
