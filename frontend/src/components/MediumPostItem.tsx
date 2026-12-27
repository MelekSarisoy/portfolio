import { formatDate } from "@/lib/format";
import type { MediumPost } from "@/lib/medium";

/** Medium'daki bir yazıya giden kart. Tıklayınca yeni sekmede Medium açılır. */
export function MediumPostItem({ post }: { post: MediumPost }) {
  return (
    <article className="card-lift rounded-xl border border-border bg-surface p-5">
      <p className="text-xs uppercase tracking-wide text-muted">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, "tr")}</time> · Medium
      </p>
      <h3 className="mt-2 text-lg font-semibold tracking-tight">
        <a href={post.href} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
          {post.title}
          <span aria-hidden="true"> ↗</span>
          <span className="sr-only"> (opens on Medium in a new tab)</span>
        </a>
      </h3>
      {post.summary && <p className="mt-2 text-muted">{post.summary}</p>}
      {post.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
          {post.tags.map((tag) => (
            <li key={tag} className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
