import { getPosts, getSettings, type Page, type PostSummary, type SiteSettings } from "@/lib/api";

// Geçici doğrulama sayfası: her istekte backend'den taze veri çeker.
export const dynamic = "force-dynamic";

async function load(): Promise<{ settings: SiteSettings; posts: Page<PostSummary> } | null> {
  try {
    const [settings, posts] = await Promise.all([getSettings(), getPosts({ size: 3 })]);
    return { settings, posts };
  } catch {
    return null;
  }
}

export default async function Home() {
  const data = await load();

  if (!data) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <p>Backend&apos;e ulaşılamıyor. Spring Boot uygulaması 8080 portunda çalışıyor mu?</p>
      </main>
    );
  }

  const { settings, posts } = data;
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <header>
        <h1 className="text-3xl font-semibold">{settings["public.site_title"] ?? "Portfolio"}</h1>
        <p className="text-neutral-600">{settings["public.tagline"]}</p>
      </header>
      <section>
        <h2 className="mb-2 text-xl font-medium">Son yazılar ({posts.totalElements})</h2>
        <ul className="list-disc space-y-1 pl-5">
          {posts.items.map((post) => (
            <li key={post.slug}>
              {post.title} <span className="text-sm text-neutral-500">· {post.readingMinutes} dk</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
