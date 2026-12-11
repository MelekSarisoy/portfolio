import Link from "next/link";
import type { PostSummary } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function PostItem({ post }: { post: PostSummary }) {
  return (
    <article className="py-5" lang={post.language}>
      <h3 className="text-lg font-medium">
        <Link href={`/blog/${post.slug}`} className="hover:text-accent">
          {post.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-muted">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, post.language)}</time> · {post.readingMinutes} min read
      </p>
      <p className="mt-2 text-muted">{post.summary}</p>
    </article>
  );
}
