import { NotFoundContent } from "@/components/NotFoundContent";
import { SiteChrome } from "@/components/SiteChrome";

// Hiçbir sayfa grubuna uymayan adresler için: genel sitenin düzeniyle gösterilir.
export default function GlobalNotFound() {
  return (
    <SiteChrome>
      <NotFoundContent />
    </SiteChrome>
  );
}
