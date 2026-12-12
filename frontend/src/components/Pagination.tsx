import Link from "next/link";

type Props = { page: number; totalPages: number; tag: string | null };

/** page 1'den başlar (adres çubuğundaki ?page=2 ikinci sayfadır). */
function hrefFor(page: number, tag: string | null): string {
  const params = new URLSearchParams();
  if (tag) {
    params.set("tag", tag);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const query = params.toString();
  return query ? `/blog?${query}` : "/blog";
}

const LINK = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent";

export function Pagination({ page, totalPages, tag }: Props) {
  if (totalPages <= 1) {
    return null;
  }
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
      {page > 1 ? (
        <Link href={hrefFor(page - 1, tag)} rel="prev" className={LINK}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={hrefFor(page + 1, tag)} rel="next" className={LINK}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
