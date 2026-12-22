import { Markdown } from "@/components/Markdown";
import { parseTags } from "@/lib/admin-posts";
import { httpsUrl } from "@/lib/format";

/** Sitedeki proje sayfasıyla aynı Markdown bileşenini ve aynı https kuralını kullanır. */
export function ProjectPreview({
  title,
  summary,
  description,
  technologiesText,
  githubUrl,
  demoUrl,
}: {
  title: string;
  summary: string;
  description: string;
  technologiesText: string;
  githubUrl: string;
  demoUrl: string;
}) {
  const technologies = parseTags(technologiesText);
  const github = httpsUrl(githubUrl.trim());
  const demo = httpsUrl(demoUrl.trim());

  return (
    <article className="rounded-lg border border-border p-5">
      <p className="mb-3 text-xs uppercase tracking-wide text-muted">Preview</p>
      <h1 className="break-words text-3xl font-semibold tracking-tight">{title.trim() || "Untitled project"}</h1>
      {summary.trim() && <p className="mt-3 break-words text-lg text-muted">{summary}</p>}
      {technologies.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">
          {technologies.map((technology) => (
            <li key={technology} className="rounded border border-border px-2 py-0.5 font-mono text-xs text-muted">
              {technology}
            </li>
          ))}
        </ul>
      )}
      {(github || demo) && (
        <div className="mt-5 flex gap-3">
          {github && (
            <a
              href={github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent"
            >
              GitHub
            </a>
          )}
          {demo && (
            <a
              href={demo}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
            >
              Live demo
            </a>
          )}
        </div>
      )}
      <div className="mt-6">
        <Markdown content={description} />
      </div>
    </article>
  );
}
