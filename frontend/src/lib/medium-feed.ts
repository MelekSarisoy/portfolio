import { getSettingsSafe } from "@/lib/api";
import { httpsUrl } from "@/lib/format";
import { mediumFeedUrl, parseMediumFeed, type MediumPost } from "@/lib/medium";

const MAX_BYTES = 1_500_000;
const REVALIDATE_SECONDS = 3600;

/** Medium beslemesini sunucuda okur. Herhangi bir sorunda boş liste döner: site asla bozulmaz. */
export async function fetchMediumPosts(profileUrl: string | null | undefined, limit = 10): Promise<MediumPost[]> {
  const feed = mediumFeedUrl(profileUrl);
  if (!feed) {
    return [];
  }
  try {
    const response = await fetch(feed, {
      headers: {
        "User-Agent": "PortfolioFeed/1.0 (+https://github.com/MelekSarisoy/portfolio)",
        Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.1",
      },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) {
      return [];
    }
    // Yönlendirme başka bir siteye gittiyse sonuç atılır.
    if (response.url && new URL(response.url).hostname !== "medium.com") {
      return [];
    }
    if (Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) {
      return [];
    }
    const xml = await response.text();
    return xml.length > MAX_BYTES ? [] : parseMediumFeed(xml, limit);
  } catch {
    return [];
  }
}

/** Medium adresi ayarlıysa profil adresi ve yazılar, değilse null. */
export async function getMedium(): Promise<{ profileUrl: string; posts: MediumPost[] } | null> {
  const settings = await getSettingsSafe();
  const profileUrl = httpsUrl(settings["public.medium_url"]);
  if (!profileUrl) {
    return null;
  }
  return { profileUrl, posts: await fetchMediumPosts(profileUrl) };
}
