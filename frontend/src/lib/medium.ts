// Medium besleme (RSS) verisini güvenle ayıklayan saf yardımcılar. Tarayıcıdan ve ağdan bağımsız, birim testlerle kapsanır.

export type MediumPost = {
  title: string;
  href: string;
  summary: string;
  /** ISO 8601 (UTC) */
  publishedAt: string;
  tags: string[];
  /** Medium'un görsel sunucusundaki kapak adresi (doğrulanmış). Tarayıcıya ASLA doğrudan verilmez, /medium-cover üzerinden sunulur. */
  image: string | null;
};

const PROFILE = /^https:\/\/medium\.com\/@([A-Za-z0-9._-]{1,60})\/?$/;
const COVER_HOST = /^(?:cdn-images-\d{1,2}|miro)\.medium\.com$/;
const MAX_TITLE = 200;
const MAX_SUMMARY = 200;
const MAX_TAGS = 5;
const MAX_TAG_LENGTH = 40;
const MAX_ITEMS_SCANNED = 50;
const MAX_COVER_URL = 400;
const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Yalnızca "https://medium.com/@kullanici" biçimindeki profil adresinden besleme adresi üretir. */
export function mediumFeedUrl(profileUrl: string | null | undefined): string | null {
  const match = PROFILE.exec((profileUrl ?? "").trim());
  return match ? `https://medium.com/feed/@${match[1]}` : null;
}

/** Yalnızca medium.com (ya da alt alan adı) bağlantısı kabul edilir. İzleme parametreleri ve # kısmı silinir. */
export function cleanMediumLink(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const trusted = url.hostname === "medium.com" || url.hostname.endsWith(".medium.com");
  if (url.protocol !== "https:" || !trusted || url.username || url.password || url.port) {
    return null;
  }
  url.search = "";
  url.hash = "";
  return url.toString();
}

/** Yalnızca Medium'un görsel sunucularındaki https adreslerini kabul eder (izleme pikselleri ve başka siteler elenir). */
export function cleanCoverUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(decodeEntities(raw).trim());
  } catch {
    return null;
  }
  const invalid =
    url.protocol !== "https:" ||
    !COVER_HOST.test(url.hostname) ||
    url.username !== "" ||
    url.password !== "" ||
    url.port !== "" ||
    url.href.length > MAX_COVER_URL;
  if (invalid) {
    return null;
  }
  url.hash = "";
  return url.toString();
}

/** HTML varlıklarını TEK geçişte çözer. Geçersiz olanlar olduğu gibi kalır. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#[xX][0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z]{2,6});/g, (whole, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      const invalid = !Number.isFinite(code) || code < 1 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff);
      return invalid ? whole : String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[body] ?? whole;
  });
}

/** HTML'i düz metne çevirir: betik ve stil blokları atılır, etiketler soyulur, boşluklar tek boşluğa iner. */
export function stripHtml(html: string): string {
  const withoutBlocks = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const spaced = withoutBlocks.replace(/<\/?(p|br|div|h[1-6]|li|ul|ol|blockquote|figure|figcaption|pre)\b[^>]*>/gi, " ");
  return decodeEntities(spaced.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function unwrapCdata(raw: string): string {
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

function tagPattern(name: string, flags: string): RegExp {
  return new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, flags);
}

function firstTag(xml: string, name: string): string | null {
  const match = tagPattern(name, "i").exec(xml);
  return match ? match[1] : null;
}

function allTags(xml: string, name: string): string[] {
  return Array.from(xml.matchAll(tagPattern(name, "gi")), (match) => match[1]);
}

function summaryFrom(html: string | null): string {
  if (!html) {
    return "";
  }
  const body = unwrapCdata(html);
  for (const paragraph of body.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) ?? []) {
    const text = stripHtml(paragraph);
    if (text.length >= 40) {
      return truncate(text, MAX_SUMMARY);
    }
  }
  return truncate(stripHtml(body), MAX_SUMMARY);
}

/** İçerikteki ilk uygun görsel: Medium'un görsel sunucularından olmayanlar ve izleme pikselleri atlanır. */
function firstCover(html: string | null): string | null {
  if (!html) {
    return null;
  }
  for (const match of unwrapCdata(html).matchAll(/<img\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const cover = cleanCoverUrl(match[1] ?? match[2] ?? "");
    if (cover) {
      return cover;
    }
  }
  return null;
}

function tagsFrom(item: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of allTags(item, "category")) {
    const tag = stripHtml(unwrapCdata(raw)).replace(/[-_]+/g, " ").trim();
    const key = tag.toLowerCase();
    if (!tag || tag.length > MAX_TAG_LENGTH || seen.has(key)) {
      continue;
    }
    seen.add(key);
    tags.push(tag);
    if (tags.length >= MAX_TAGS) {
      break;
    }
  }
  return tags;
}

/** Besleme metninden yazıları çıkarır: geçersiz ya da güvensiz olanlar atılır, en yeni önce gelir. */
export function parseMediumFeed(xml: string, limit = 10): MediumPost[] {
  const posts: MediumPost[] = [];
  let scanned = 0;
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    if (scanned++ >= MAX_ITEMS_SCANNED) {
      break;
    }
    const item = match[1];
    const title = truncate(stripHtml(unwrapCdata(firstTag(item, "title") ?? "")), MAX_TITLE);
    const href = cleanMediumLink(stripHtml(unwrapCdata(firstTag(item, "link") ?? "")));
    const published = new Date(stripHtml(unwrapCdata(firstTag(item, "pubDate") ?? "")));
    if (!title || !href || Number.isNaN(published.getTime())) {
      continue;
    }
    const content = firstTag(item, "content:encoded");
    const description = firstTag(item, "description");
    posts.push({
      title,
      href,
      summary: summaryFrom(description) || summaryFrom(content),
      publishedAt: published.toISOString(),
      tags: tagsFrom(item),
      image: firstCover(content) ?? firstCover(description),
    });
  }
  posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return posts.slice(0, Math.max(0, limit));
}
