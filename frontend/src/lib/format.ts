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
