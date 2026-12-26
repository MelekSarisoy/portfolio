export function formatDate(iso: string, language: string): string {
  return new Intl.DateTimeFormat(language === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/** Yalnızca https:// adreslerini geçirir, geri kalanı yok sayar (savunma amaçlı ikinci kontrol). */
export function httpsUrl(value: string | null | undefined): string | null {
  return value && value.startsWith("https://") ? value : null;
}

/** Görsel adresleri: yalnızca kendi sunucumuzdaki yüklenen medya (CSP img-src 'self' ile uyumlu). */
export function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return isSiteMediaPath(value) ? value : null;
}

/** Ad soyaddan en fazla iki harflik baş harfler ("Melek Sarısoy" -> "MS"). Ad boşsa "?" döner. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return "?";
  }
  const picked = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return picked.map((word) => Array.from(word)[0].toLocaleUpperCase("tr-TR")).join("");
}

/** Projelerdeki teknolojileri tekilleştirir (büyük/küçük harf farkı yok sayılır), ilk yazımı ve sırayı korur. */
export function collectTechnologies(projects: { technologies: string[] }[], limit = 12): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const project of projects) {
    for (const raw of project.technologies) {
      const technology = raw.trim();
      const key = technology.toLowerCase();
      if (!technology || seen.has(key)) {
        continue;
      }
      seen.add(key);
      result.push(technology);
      if (result.length >= limit) {
        return result;
      }
    }
  }
  return result;
}

const SITE_MEDIA_PATH = /^\/api\/public\/media\/[A-Za-z0-9-]{1,64}\.(png|jpe?g|gif|webp)$/;

/** Bu sitenin yüklenmiş görsellerinden birinin adresi mi? (kod.uzantı biçimi, başka yol, sorgu ya da boşluk yok) */
export function isSiteMediaPath(value: string): boolean {
  return SITE_MEDIA_PATH.test(value);
}
