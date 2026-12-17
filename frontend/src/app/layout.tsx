import type { Metadata } from "next";
import { headers } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettingsSafe } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettingsSafe();
  const title = settings["public.site_title"] ?? "Portfolio";
  const description = settings["public.seo_description"] ?? settings["public.tagline"];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s · ${title}` },
    description,
    openGraph: { type: "website", siteName: title, title, description },
    twitter: { card: "summary" },
    alternates: { types: { "application/rss+xml": "/rss.xml" } },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Nonce'lu CSP için tüm sayfalar istek anında çizilmeli (404 dahil).
  await connection();
  // Yönetim panelinde herkese açık sitenin üst menüsü ve alt bilgisi görünmez (bkz. proxy.ts).
  const pathname = (await headers()).get("x-pathname") ?? "";
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body suppressHydrationWarning className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-foreground"
        >
          Skip to content
        </a>
        {!isAdmin && <SiteHeader />}
        <main
          id="main"
          className={isAdmin ? "flex-1" : "mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6"}
        >
          {children}
        </main>
        {!isAdmin && <SiteFooter />}
      </body>
    </html>
  );
}
