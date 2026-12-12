import Link from "next/link";
import { getSettingsSafe } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

export async function SiteFooter() {
  const settings = await getSettingsSafe();
  const title = settings["public.site_title"] ?? "Portfolio";
  const links = [
    { label: "GitHub", href: httpsUrl(settings["public.github_url"]) },
    { label: "LinkedIn", href: httpsUrl(settings["public.linkedin_url"]) },
  ].filter((link): link is { label: string; href: string } => link.href !== null);

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          © {new Date().getFullYear()} {title}
        </p>
        <ul className="flex gap-5">
          <li>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
          </li>
          {links.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
