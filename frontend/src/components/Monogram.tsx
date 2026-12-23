import { initialsOf } from "@/lib/format";

/** Fotoğraf yerine geçen, gradyanlı baş harf rozeti. */
export function Monogram({ name, size = "sm" }: { name: string; size?: "sm" | "lg" }) {
  const dimension = size === "lg" ? "h-24 w-24 text-3xl" : "h-8 w-8 text-xs";
  return (
    <span
      aria-hidden="true"
      className={`bg-monogram inline-flex ${dimension} shrink-0 items-center justify-center rounded-full font-semibold text-accent-foreground`}
    >
      {initialsOf(name)}
    </span>
  );
}
