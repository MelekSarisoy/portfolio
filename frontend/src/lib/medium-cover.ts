import { createHash } from "node:crypto";

// Yalnızca sunucuda kullanılır. Kapak görseli adresinin özeti: tahmin edilemez, adres değişirse kod da değişir.
export function coverIdFor(image: string): string {
  return createHash("sha256").update(image).digest("hex").slice(0, 20);
}

/** Tarayıcıya verilen adres: Medium'a değil, kendi sunucumuzdaki /medium-cover rotasına gider. */
export function coverPathFor(image: string | null): string | null {
  return image ? `/medium-cover/${coverIdFor(image)}` : null;
}
