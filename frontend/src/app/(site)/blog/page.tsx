import type { Metadata } from "next";
import { MediumSection } from "@/components/MediumSection";
import { PageHeader } from "@/components/PageHeader";
import { getMedium } from "@/lib/medium-feed";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { PostItem } from "@/components/PostItem";
import { TagFilter } from "@/components/TagFilter";
import { getPosts, getTags, type TagWithCount } from "@/lib/api";

export const metadata: Metadata = { title: "Blog" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;
const MAX_PAGE = 10_000;
const TAG_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  // Adres çubuğundan gelen değerlere güvenme: bozuksa yok say.
  const rawTag = first(params.tag);
  const tag = rawTag && rawTag.length <= 100 && TAG_SLUG.test(rawTag) ? rawTag : null;
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 && parsedPage <= MAX_PAGE ? parsedPage : 1;

  const [posts, tags, medium] = await Promise.all([
    getPosts({ page: page - 1, size: PAGE_SIZE, tag: tag ?? undefined }).catch(() => null),
    getTags().catch((): TagWithCount[] => []),
    getMedium(),
  ]);
  const tagName = tag ? (tags.find((t) => t.slug === tag)?.name ?? tag) : null;
  const hasMedium = !tag && page === 1 && medium !== null && medium.posts.length > 0;

  return (
    <>
      <PageHeader
        eyebrow={tagName ? "Tag" : "Writing"}
        title={tagName ? `Posts tagged: ${tagName}` : "Blog"}
        description={tagName ? undefined : "Notes on what I build and learn."}
      />
      {!tag && page === 1 && medium && <MediumSection medium={medium} />}
      <TagFilter tags={tags} active={tag} />

      {posts === null && <p className="mt-6 text-muted">Posts are temporarily unavailable. Please try again shortly.</p>}

      {posts !== null && posts.items.length === 0 && !hasMedium && (
        <p className="mt-6 text-muted">
          {page > 1 ? "There are no posts on this page. " : "No posts yet. "}
          <Link href="/blog" className="text-accent hover:underline">
            Back to all posts
          </Link>
        </p>
      )}

      {posts !== null && posts.items.length > 0 && (
        <>
          {hasMedium && <h2 className="mt-12 text-xl font-semibold tracking-tight">On this site</h2>}
          <div className="mt-6 grid gap-4">
            {posts.items.map((post) => (
              <PostItem key={post.slug} post={post} />
            ))}
          </div>
          <Pagination page={page} totalPages={posts.totalPages} tag={tag} />
        </>
      )}
    </>
  );
}
