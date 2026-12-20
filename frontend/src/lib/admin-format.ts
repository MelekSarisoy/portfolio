// Yönetim paneli için saf biçimlendirme yardımcıları (tarayıcıdan bağımsız, test edilebilir).

// Yalnızca basit adresler: "%", "?", "=", "," ve boşluk gibi mailto'yu bozabilecek karakterler yok.
const SIMPLE_EMAIL = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/** Güvenli bir mailto bağlantısı ya da null. Ziyaretçinin yazdığı adres buraya doğrudan girer. */
export function safeMailtoHref(email: string, subject?: string): string | null {
  const address = email.trim();
  if (address.length > 254 || !SIMPLE_EMAIL.test(address)) {
    return null;
  }
  return subject ? `mailto:${address}?subject=${encodeURIComponent(subject)}` : `mailto:${address}`;
}

export function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone }).format(date);
}

/** Liste için tek satırlık önizleme: boşluklar ve satır sonları tek boşluğa iner. */
export function previewOf(text: string, maxLength = 80): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > maxLength ? `${flat.slice(0, maxLength).trimEnd()}…` : flat;
}
