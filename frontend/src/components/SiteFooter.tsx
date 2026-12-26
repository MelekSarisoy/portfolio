import Link from "next/link";
import { Monogram } from "@/components/Monogram";
import { getCvAvailable, getSettingsSafe } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

const EXPLORE = [
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const LINK = "text-muted hover:text-foreground";

export async function SiteFooter() {
  const [settings, hasCv] = await Promise.all([getSettingsSafe(), getCvAvailable()]);
  const title = settings["public.site_title"] ?? "Portfolio";
  const tagline = settings["public.tagline"];
  const elsewhere = [
    { label: "GitHub", href: httpsUrl(settings["public.github_url"]) },
    { label: "LinkedIn", href: httpsUrl(settings["public.linkedin_url"]) },
    { label: "Medium", href: httpsUrl(settings["public.medium_url"]) },
  ].filter((link): link is { label: string; href: string } => link.href !== null);

  return (
    <footer className="mt-16 border-t border-border bg-surface/50">
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="flex items-center gap-2.5 font-semibold tracking-tight">
            <Monogram name={title} imageUrl={settings["public.profile_image_url"]} />
            {title}
          </p>
          {tagline && <p className="mt-3 max-w-xs text-sm text-muted">{tagline}</p>}
        </div>

        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {EXPLORE.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={LINK}>
                  {item.label}
                </Link>
              </li>
            ))}
            {hasCv && (
              <li>
                <a href="/api/public/cv" target="_blank" rel="noopener" className={LINK}>
                  CV
                </a>
              </li>
            )}
            <li>
              <a href="/rss.xml" className={LINK}>
                RSS feed
              </a>
            </li>
          </ul>
        </nav>

        {elsewhere.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold">Elsewhere</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {elsewhere.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {link.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-muted sm:px-6">
          <p>
            © {new Date().getFullYear()} {title}
          </p>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
