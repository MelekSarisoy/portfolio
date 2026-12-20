import { AdminApiError, readCookie, toApiError } from "@/lib/admin-http";

/** Yalnızca tarayıcıda (client component'lerden) kullanılır: document ve window'a erişir. */

const CSRF_COOKIE = "XSRF-TOKEN";
const CSRF_HEADER = "X-XSRF-TOKEN";

export type AdminInfo = { email: string; twoFactorEnabled: boolean };

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  json?: unknown;
  form?: FormData;
  /** Oturum süresi dolduysa giriş sayfasına yönlendir (giriş ve "ben kimim" istekleri bunu kapatır). */
  redirectOnUnauthorized?: boolean;
};

async function csrfToken(): Promise<string> {
  const fromCookie = readCookie(CSRF_COOKIE, document.cookie);
  if (fromCookie) {
    return fromCookie;
  }
  const response = await fetch("/api/admin/auth/csrf", { cache: "no-store" });
  if (!response.ok) {
    throw toApiError(response.status, null);
  }
  const body = (await response.json()) as { token?: unknown };
  if (typeof body.token !== "string") {
    throw new AdminApiError(500, "Unexpected CSRF response");
  }
  return body.token;
}

function clearCsrfCookie(): void {
  document.cookie = `${CSRF_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
}

async function send(path: string, method: string, options: Options): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: BodyInit | undefined;
  if (options.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.json);
  } else if (options.form) {
    body = options.form; // tarayıcı Content-Type'ı (boundary ile) kendisi ekler
  }
  if (method !== "GET") {
    headers[CSRF_HEADER] = await csrfToken();
  }
  return fetch(`/api/admin${path}`, {
    method,
    headers,
    body,
    cache: "no-store",
    credentials: "same-origin",
  });
}

export async function adminRequest<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? "GET";
  let response = await send(path, method, options);

  if (response.status === 403 && method !== "GET") {
    // Eski ya da bozuk bir CSRF çerezi olabilir: çerezi silip yeni bir anahtarla bir kez daha dene.
    // 403, istek işlenmeden reddedildiği anlamına gelir, yani tekrar denemek yan etki yaratmaz.
    clearCsrfCookie();
    response = await send(path, method, options);
  }

  if (response.status === 401 && options.redirectOnUnauthorized !== false) {
    // Bilerek tam sayfa yönlendirme: oturum bittiğinde panelin bellekteki tüm durumu sıfırlanır.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
  }
  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => null);
    throw toApiError(response.status, problem);
  }
  const text = await response.text(); // 200/204 boş gövde (çıkış gibi) olabilir
  return (text ? JSON.parse(text) : undefined) as T;
}

export function fetchAdminInfo(): Promise<AdminInfo> {
  return adminRequest<AdminInfo>("/auth/me", { redirectOnUnauthorized: false });
}

export function adminLogin(email: string, password: string, code: string): Promise<AdminInfo> {
  return adminRequest<AdminInfo>("/auth/login", {
    method: "POST",
    json: { email, password, ...(code ? { code } : {}) },
    redirectOnUnauthorized: false,
  });
}

export function adminLogout(): Promise<void> {
  return adminRequest<void>("/auth/logout", { method: "POST", redirectOnUnauthorized: false });
}

/** Herkese açık uç: yüklü bir CV var mı? */
export async function fetchCvAvailable(): Promise<boolean | null> {
  try {
    const response = await fetch("/api/public/cv/status", { cache: "no-store" });
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as { available?: unknown };
    return body.available === true;
  } catch {
    return null;
  }
}
