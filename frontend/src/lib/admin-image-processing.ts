import { MAX_IMAGE_SIDE, fitWithin, type ImagePlan } from "@/lib/admin-images";

// Yalnızca tarayıcıda çalışır (createImageBitmap, canvas). Mantığı admin-images.ts içindedir.

const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/**
 * Görseli bir tuvale çizip aynı biçimde yeniden kodlar: bu işlem EXIF (konum dahil) ve diğer üst bilgileri atar,
 * dönük çekilmiş fotoğrafın yönünü düzeltir ve en uzun kenarı küçültür. Başarısız olursa hata fırlatır:
 * çağıran taraf orijinal dosyayı ASLA yüklemez.
 */
export async function processImage(file: File, plan: Extract<ImagePlan, { action: "process" }>): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_IMAGE_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas is not available");
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, plan.type, plan.quality));
    // Tarayıcı istenen biçimi üretemezse sessizce PNG'ye düşer: bunu kabul etmeyiz.
    if (!blob || blob.type !== plan.type) {
      throw new Error("The browser could not encode the image");
    }
    return new File([blob], `image.${EXTENSION[plan.type]}`, { type: plan.type });
  } finally {
    bitmap.close();
  }
}
