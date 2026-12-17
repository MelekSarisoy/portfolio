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
