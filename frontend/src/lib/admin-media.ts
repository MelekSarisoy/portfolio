// CV yükleme ekranının saf yardımcıları: tarayıcıdan bağımsız, birim testlerle kapsanır.

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "—";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    const kilobytes = bytes / 1024;
    return `${kilobytes.toFixed(kilobytes < 10 ? 1 : 0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Tarayıcıdaki ön kontrol. Asıl karar sunucuda verilir: dosyanın içeriğine bakılır, adına değil. */
export function validateCvFile(file: { name: string; size: number }): string | null {
  if (!/\.pdf$/i.test(file.name)) {
    return "Only PDF files are accepted.";
  }
  if (file.size <= 0) {
    return "The file is empty.";
  }
  if (file.size > MAX_CV_BYTES) {
    return `The file is larger than 5 MB (${formatBytes(file.size)}).`;
  }
  return null;
}

export function cvUploadError(status: number | null): string {
  if (status === 413) {
    return "That file is larger than 5 MB.";
  }
  if (status === 415) {
    return "Only genuine PDF files are accepted. The content of the file is checked, not just its name.";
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
  return "The file could not be uploaded. Please try again.";
}
