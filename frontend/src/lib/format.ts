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

/** Görsel adresleri: yalnızca https:// ya da kendi sunucumuzdaki yüklenen medya. */
export function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return value.startsWith("https://") || value.startsWith("/api/public/media/") ? value : null;
}
