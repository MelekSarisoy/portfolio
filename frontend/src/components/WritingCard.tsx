import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { CardData } from "@/lib/writing-card";

const CARD =
  "card-lift group relative block aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Görselli yazı kartı. Başlık, görselin üstündeki koyu gölge katmanı sayesinde her görselde okunur. */
export function WritingCard({ card }: { card: CardData }) {
  const content = (
    <>
      <div aria-hidden="true" className="accent-bar absolute inset-0" />
      {card.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={card.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="text-xs uppercase tracking-wide text-white/80">
          <time dateTime={card.date}>{formatDate(card.date, "tr")}</time> · {card.label}
        </p>
        <h3 className="mt-1 line-clamp-3 text-lg font-semibold leading-snug">
          {card.title}
          {card.external && <span aria-hidden="true"> ↗</span>}
        </h3>
        {card.external && <span className="sr-only">(opens on Medium in a new tab)</span>}
      </div>
    </>
  );

  return card.external ? (
    <a href={card.href} target="_blank" rel="noopener noreferrer" className={CARD}>
      {content}
    </a>
  ) : (
    <Link href={card.href} className={CARD}>
      {content}
    </Link>
  );
}
