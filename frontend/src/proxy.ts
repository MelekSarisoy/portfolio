import { NextResponse, type NextRequest } from "next/server";

const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/**
 * Her istek için yeni bir nonce üretir ve sıkı bir Content-Security-Policy uygular.
 * Next.js nonce'u kendi <script>/<style> etiketlerine kendisi ekler.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  // Yalnızca gerçek bir https sitesinde: yerelde (http) bu iki başlık siteyi bozar.
  const httpsSite = (process.env.SITE_URL ?? "").startsWith("https://");

  const directives = [
    "default-src 'self'",
    // 'strict-dynamic': nonce'lu betiğin yüklediği betikler (Turnstile) güvenilir sayılır.
    // Adres kaynağı eski tarayıcılar için yedek, yeni tarayıcılar yok sayar.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${TURNSTILE_ORIGIN}${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${TURNSTILE_ORIGIN}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (httpsSite) {
    directives.push("upgrade-insecure-requests");
  }
  const csp = directives.join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Kök yerleşim, panel sayfalarında herkese açık sitenin üst menüsünü gizlemek için kullanır.
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (httpsSite) {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  }
  return response;
}

export const config = {
  matcher: [
    {
      // API (backend'e yönlendirilir), statik dosyalar ve HTML olmayan yanıtlar hariç.
      source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|rss.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
