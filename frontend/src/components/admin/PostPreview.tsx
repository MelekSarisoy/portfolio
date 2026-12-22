import { Markdown } from "@/components/Markdown";
import { estimateReadingMinutes } from "@/lib/admin-posts";

/** Sitedeki yazı sayfasıyla aynı Markdown bileşenini kullanır: önizleme ile gerçek görünüm aynı kurallardan geçer. */
export function PostPreview({
  title,
  summary,
  content,
  language,
}: {
  title: string;
  summary: string;
  content: string;
  language: string;
}) {
  return (
    <article lang={language} className="rounded-lg border border-border p-5">
      <p className="mb-3 text-xs uppercase tracking-wide text-muted">Preview</p>
      <h1 className="break-words text-3xl font-semibold tracking-tight">{title.trim() || "Untitled post"}</h1>
      <p className="mt-2 text-sm text-muted">About {estimateReadingMinutes(content)} min read</p>
      {summary.trim() && (
        <p className="mt-3 break-words text-sm text-muted">
          <span className="font-medium text-foreground">Summary (shown in lists): </span>
          {summary}
        </p>
      )}
      <div className="mt-6">
        <Markdown content={content} />
      </div>
    </article>
  );
}
