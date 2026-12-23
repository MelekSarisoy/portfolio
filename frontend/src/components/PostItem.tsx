import Link from "next/link";
import type { PostSummary } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function PostItem({ post }: { post: PostSummary }) {
  return (
    <article lang={post.language} className="card-lift rounded-xl border border-border bg-surface p-5">
      <p className="text-xs uppercase tracking-wide text-muted">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, post.language)}</time> · {post.readingMinutes}{" "}
        min read
      </p>
      <h3 className="mt-2 text-lg font-semibold tracking-tight">
        <Link href={`/blog/${post.slug}`} className="hover:text-accent">
          {post.title}
        </Link>
      </h3>
      <p className="mt-2 text-muted">{post.summary}</p>
      {post.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
          {post.tags.map((tag) => (
            <li key={tag.slug} className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
              {tag.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
