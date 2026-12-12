import Link from "next/link";
import { getCvAvailable, getSettingsSafe } from "@/lib/api";

const NAV = [
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export async function SiteHeader() {
  const [settings, hasCv] = await Promise.all([getSettingsSafe(), getCvAvailable()]);
  const title = settings["public.site_title"] ?? "Portfolio";

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
        <Link href="/" className="font-semibold tracking-tight">
          {title}
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-muted hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
            {hasCv && (
              <li>
                <a href="/api/public/cv" target="_blank" rel="noopener" className="text-muted hover:text-foreground">
                  CV
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
