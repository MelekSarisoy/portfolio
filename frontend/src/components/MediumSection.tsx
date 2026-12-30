import { WritingCard } from "@/components/WritingCard";
import type { MediumPost } from "@/lib/medium";
import { cardOf } from "@/lib/writing-card";

export function MediumSection({ medium }: { medium: { profileUrl: string; posts: MediumPost[] } }) {
  return (
    <section aria-labelledby="medium-heading" className="mt-6">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="medium-heading" className="text-xl font-semibold tracking-tight">
          Articles on Medium
        </h2>
        <a href={medium.profileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-accent hover:underline">
          All on Medium ↗
        </a>
      </div>
      {medium.posts.length === 0 ? (
        <p className="text-muted">
          The latest articles could not be loaded right now.{" "}
          <a href={medium.profileUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            Read them on Medium ↗
          </a>
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {medium.posts.map((post) => {
            const card = cardOf({ kind: "medium", post });
            return <WritingCard key={card.key} card={card} />;
          })}
        </div>
      )}
    </section>
  );
}
