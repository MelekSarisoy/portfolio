"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActiveNav } from "@/lib/admin-nav";

const NAV = [
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const BASE = "rounded-md px-3 py-1.5 transition-colors";
const ACTIVE = "bg-surface font-medium text-foreground";
const IDLE = "text-muted hover:bg-surface hover:text-foreground";

export function NavLinks({ hasCv }: { hasCv: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-1 text-sm">
        {NAV.map((item) => {
          const active = isActiveNav(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`${BASE} ${active ? ACTIVE : IDLE}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        {hasCv && (
          <li>
            <a href="/api/public/cv" target="_blank" rel="noopener" className={`${BASE} ${IDLE}`}>
              CV
            </a>
          </li>
        )}
      </ul>
    </nav>
  );
}
