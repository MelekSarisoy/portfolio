import { safeImageUrl } from "@/lib/format";
import { coverPathFor } from "@/lib/medium-cover";
import type { WritingItem } from "@/lib/writing";

export type CardData = {
  key: string;
  href: string;
  external: boolean;
  title: string;
  date: string;
  label: string;
  image: string | null;
};

/** Sitedeki ve Medium'daki yazıları aynı kart biçimine çevirir. */
export function cardOf(item: WritingItem): CardData {
  if (item.kind === "medium") {
    const { post } = item;
    return {
      key: post.href,
      href: post.href,
      external: true,
      title: post.title,
      date: post.publishedAt,
      label: "Medium",
      image: coverPathFor(post.image),
    };
  }
  const { post } = item;
  return {
    key: post.slug,
    href: `/blog/${post.slug}`,
    external: false,
    title: post.title,
    date: post.publishedAt,
    label: `${post.readingMinutes} min read`,
    image: safeImageUrl(post.coverImageUrl),
  };
}
