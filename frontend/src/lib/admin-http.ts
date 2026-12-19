/** Yönetim paneli istemcisinin saf (tarayıcıdan bağımsız) yardımcıları. */

export class AdminApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: string | null = null,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(detail ?? `Request failed with status ${status}`);
    this.name = "AdminApiError";
  }
}

/** Çerez başlığından adı tam eşleşen çerezin değerini okur. Yoksa ya da bozuksa null. */
export function readCookie(name: string, cookieHeader: string): string | null {
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) {
      continue;
    }
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Backend'in problem+json yanıtını (detail, errors) güvenle ayrıştırır. */
export function toApiError(status: number, body: unknown): AdminApiError {
  const problem = (typeof body === "object" && body !== null ? body : {}) as { detail?: unknown; errors?: unknown };
  const detail = typeof problem.detail === "string" ? problem.detail : null;
  const fieldErrors: Record<string, string> = {};
  if (typeof problem.errors === "object" && problem.errors !== null && !Array.isArray(problem.errors)) {
    for (const [key, value] of Object.entries(problem.errors)) {
      if (typeof value === "string") {
        fieldErrors[key] = value;
      }
    }
  }
  return new AdminApiError(status, detail, fieldErrors);
}

/** Giriş hatası için ekranda gösterilecek metin. Hangi bilginin yanlış olduğunu bilerek söylemez. */
export function loginFailureMessage(status: number | null): string {
  if (status === 401) {
    return "Sign-in failed. Check your details. A code can only be used once: if you just used it, wait for the next one.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a while and try again.";
  }
  if (status === 403) {
    return "Your browser session is out of date. Reload the page and try again.";
  }
  if (status === null) {
    return "The server could not be reached. Check your connection and that the backend is running.";
  }
  if (status >= 500) {
    return `The server could not be reached or had a problem (error ${status}). Check that the backend is running.`;
  }
  return `Sign-in is unavailable right now (error ${status}). Please try again in a moment.`;
}
