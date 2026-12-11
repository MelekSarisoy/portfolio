import type { Metadata } from "next";
import { Markdown } from "@/components/Markdown";
import { getSettingsSafe } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

export const metadata: Metadata = { title: "About" };
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const settings = await getSettingsSafe();
  const about = settings["public.about_markdown"];
  const links = [
    { label: "GitHub", href: httpsUrl(settings["public.github_url"]) },
    { label: "LinkedIn", href: httpsUrl(settings["public.linkedin_url"]) },
  ].filter((link): link is { label: string; href: string } => link.href !== null);

  return (
    <article>
      <h1 className="text-3xl font-semibold tracking-tight">About</h1>
      <div className="mt-6">
        {about ? <Markdown content={about} /> : <p className="text-muted">This page has not been written yet.</p>}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="/api/public/cv" target="_blank" rel="noopener" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90">
          View CV
        </a>
        {links.map((link) => (
          <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent">
            {link.label}
          </a>
        ))}
      </div>
    </article>
  );
}
