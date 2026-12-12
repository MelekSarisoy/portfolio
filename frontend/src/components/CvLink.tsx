import { getCvAvailable } from "@/lib/api";

const STYLES = {
  primary: "rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90",
  secondary: "rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent",
};

/** Yüklü CV yoksa hiçbir şey çizmez. */
export async function CvLink({ variant }: { variant: keyof typeof STYLES }) {
  if (!(await getCvAvailable())) {
    return null;
  }
  return (
    <a href="/api/public/cv" target="_blank" rel="noopener" className={STYLES[variant]}>
      View CV
    </a>
  );
}
