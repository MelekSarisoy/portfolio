import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { getPost } from "@/lib/api";
import { formatDate, safeImageUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug).catch(() => null);
  if (!post) {
    return { title: "Post not found" };
  }
  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.publishedAt,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) {
    notFound();
  }
  const cover = safeImageUrl(post.coverImageUrl);

  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/blog" className="text-sm text-muted hover:text-foreground">
        ← All posts
      </Link>
      <h1 lang={post.language} className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        {post.title}
      </h1>
      <p className="mt-3 text-sm text-muted">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, post.language)}</time> · {post.readingMinutes} min read
      </p>
      {post.tags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
          {post.tags.map((tag) => (
            <li key={tag.slug}>
              <Link
                href={`/blog?tag=${encodeURIComponent(tag.slug)}`}
                className="rounded-full border border-border px-3 py-1 text-sm text-muted hover:border-accent hover:text-foreground"
              >
                {tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="mt-6 h-auto w-full rounded-lg border border-border" />
      )}
      <div lang={post.language} className="mt-6">
        <Markdown content={post.contentMarkdown} />
      </div>
    </article>
  );
}
