import Link from "next/link";
import { Monogram } from "@/components/Monogram";
import { NavLinks } from "@/components/NavLinks";
import { getCvAvailable, getSettingsSafe } from "@/lib/api";

export async function SiteHeader() {
  const [settings, hasCv] = await Promise.all([getSettingsSafe(), getCvAvailable()]);
  const title = settings["public.site_title"] ?? "Portfolio";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Monogram name={title} imageUrl={settings["public.profile_image_url"]} />
          <span>{title}</span>
        </Link>
        <NavLinks hasCv={hasCv} />
      </div>
    </header>
  );
}
