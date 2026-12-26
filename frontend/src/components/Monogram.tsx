"use client";

import { useState } from "react";
import { initialsOf, safeImageUrl } from "@/lib/format";

/** Profil fotoğrafı (varsa) ya da gradyanlı baş harf rozeti. Fotoğraf yüklenemezse rozete döner. */
export function Monogram({
  name,
  size = "sm",
  imageUrl,
}: {
  name: string;
  size?: "sm" | "lg";
  imageUrl?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const dimension = size === "lg" ? "h-24 w-24 text-3xl" : "h-8 w-8 text-xs";
  const photo = failed ? null : safeImageUrl(imageUrl);

  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt=""
        onError={() => setFailed(true)}
        className={`${dimension} shrink-0 rounded-full border border-border object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`bg-monogram inline-flex ${dimension} shrink-0 items-center justify-center rounded-full font-semibold text-accent-foreground`}
    >
      {initialsOf(name)}
    </span>
  );
}
