import Link from "next/link";
import type { TagWithCount } from "@/lib/api";

const BASE = "rounded-full border px-3 py-1 text-sm";
const ACTIVE = "border-accent bg-accent text-accent-foreground";
const IDLE = "border-border text-muted hover:border-accent hover:text-foreground";

export function TagFilter({ tags, active }: { tags: TagWithCount[]; active: string | null }) {
  if (tags.length === 0) {
    return null;
  }
  return (
    <nav aria-label="Filter posts by tag" className="mt-4">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/blog"
            aria-current={active === null ? "page" : undefined}
            className={`${BASE} ${active === null ? ACTIVE : IDLE}`}
          >
            All
          </Link>
        </li>
        {tags.map((tag) => (
          <li key={tag.slug}>
            <Link
              href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
              aria-current={active === tag.slug ? "page" : undefined}
              className={`${BASE} ${active === tag.slug ? ACTIVE : IDLE}`}
            >
              {tag.name} <span className="opacity-70">({tag.postCount})</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
