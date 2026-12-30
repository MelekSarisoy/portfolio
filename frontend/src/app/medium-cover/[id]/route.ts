import { coverIdFor } from "@/lib/medium-cover";
import { cleanCoverUrl } from "@/lib/medium";
import { getMedium } from "@/lib/medium-feed";

// Kapak görsellerini ziyaretçinin tarayıcısı yerine sunucumuz indirir: ziyaretçi bilgisi Medium'a gitmez, CSP bozulmaz.
// Açık bir vekil değildir: yalnızca o an beslemede görünen yazıların kapağı verilir.
export const dynamic = "force-dynamic";

const ID = /^[0-9a-f]{20}$/;
const MAX_BYTES = 2_000_000;
const MAX_REDIRECTS = 2;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const HEADERS = {
  "User-Agent": "PortfolioFeed/1.0 (+https://github.com/MelekSarisoy/portfolio)",
  Accept: "image/*",
};

function notFound(): Response {
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}

async function fetchCover(start: string): Promise<{ bytes: ArrayBuffer; type: string } | null> {
  let current = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(current, {
      headers: HEADERS,
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400 },
    });
    if (REDIRECTS.has(response.status)) {
      // Her yönlendirme yeniden doğrulanır: yalnızca Medium'un görsel sunucularına gidilebilir.
      const location = response.headers.get("location");
      const next = location ? cleanCoverUrl(new URL(location, current).toString()) : null;
      if (!next) {
        return null;
      }
      current = next;
      continue;
    }
    if (!response.ok) {
      return null;
    }
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!TYPES.has(type) || Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) {
      return null;
    }
    const bytes = await response.arrayBuffer();
    return bytes.byteLength > 0 && bytes.byteLength <= MAX_BYTES ? { bytes, type } : null;
  }
  return null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await context.params;
  if (!ID.test(id)) {
    return notFound();
  }
  try {
    const medium = await getMedium();
    const source = medium?.posts.find((post) => post.image !== null && coverIdFor(post.image) === id)?.image ?? null;
    if (!source) {
      return notFound();
    }
    const cover = await fetchCover(source);
    if (!cover) {
      return notFound();
    }
    return new Response(cover.bytes, {
      headers: {
        "Content-Type": cover.type,
        "Cache-Control": "public, max-age=604800, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return notFound();
  }
}
