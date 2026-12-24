import { formatBytes } from "@/lib/admin-media";

// Görsel yükleme ekranının saf yardımcıları: tarayıcıdan bağımsız, birim testlerle kapsanır.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // sunucu sınırı
export const MAX_INPUT_BYTES = 40 * 1024 * 1024; // küçültülecek orijinal için üst sınır
export const MAX_IMAGE_SIDE = 1600;
export const MAX_BATCH = 10;

export type ProcessType = "image/jpeg" | "image/png" | "image/webp";

export type ImagePlan =
  | { action: "process"; type: ProcessType; quality: number | undefined }
  | { action: "passthrough" }
  | { action: "reject"; reason: string };

function processType(type: string): ProcessType | null {
  return type === "image/jpeg" || type === "image/png" || type === "image/webp" ? type : null;
}

/** Dosya için ne yapılacağına karar verir: tarayıcıda yeniden kodla, olduğu gibi yükle ya da reddet. */
export function planImage(file: { size: number; type: string }): ImagePlan {
  if (file.size <= 0) {
    return { action: "reject", reason: "The file is empty." };
  }
  const reencodable = processType(file.type);
  if (reencodable !== null) {
    if (file.size > MAX_INPUT_BYTES) {
      return {
        action: "reject",
        reason: `The file is too large to process (${formatBytes(file.size)}). The limit is 40 MB.`,
      };
    }
    return { action: "process", type: reencodable, quality: reencodable === "image/png" ? undefined : 0.85 };
  }
  if (file.type === "image/gif") {
    if (file.size > MAX_IMAGE_BYTES) {
      return {
        action: "reject",
        reason: `The GIF is larger than 5 MB (${formatBytes(file.size)}). GIFs are not resized.`,
      };
    }
    return { action: "passthrough" };
  }
  return { action: "reject", reason: "Only PNG, JPEG, WebP and GIF images are accepted." };
}

/** En uzun kenarı sınıra indirir, oranı korur, büyütmez, hiçbir kenarı sıfır yapmaz. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  const scale = longest > maxSide ? maxSide / longest : 1;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Markdown görsel kodu. Alt metindeki sözdizimini bozacak karakterler kaçışlanır, satır sonları boşluğa iner. */
export function markdownFor(url: string, alt: string): string {
  const cleanAlt = alt
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([\\[\]])/g, "\\$1");
  return `![${cleanAlt}](${url})`;
}

export function imageUploadError(status: number | null): string {
  if (status === 413) {
    return "The server rejected the image because it is larger than 5 MB.";
  }
  if (status === 415) {
    return "The server did not recognise the file as a PNG, JPEG, WebP or GIF image.";
  }
  if (status === 400) {
    return "The file is empty or could not be read.";
  }
  if (status === 429) {
    return "Too many requests. Please wait a while and try again.";
  }
  if (status === null) {
    return "The server could not be reached. Check that the backend is running.";
  }
  return "The image could not be uploaded. Please try again.";
}
