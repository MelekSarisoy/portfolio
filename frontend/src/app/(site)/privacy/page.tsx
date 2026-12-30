import type { Metadata } from "next";
import { getSettingsSafe } from "@/lib/api";

export const metadata: Metadata = { title: "Privacy notice" };
export const dynamic = "force-dynamic";

// ŞABLON: Yayına almadan önce gözden geçir. Saklama süresi, hizmet sağlayıcılar ve
// başvuru yöntemi gerçek uygulamanla uyuşmalı. Hukuki danışmanlık değildir.
export default async function PrivacyPage() {
  const settings = await getSettingsSafe();
  const owner = settings["public.site_title"] ?? "Site sahibi";

  return (
    <article lang="tr" className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Gizlilik ve Kişisel Verilerin Korunması Aydınlatma Metni</h1>
      <p className="mt-3 text-muted">
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, bu web sitesindeki iletişim formu
        aracılığıyla paylaştığınız kişisel verilerin nasıl işlendiğini açıklar.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Veri sorumlusu</h2>
      <p className="mt-2 leading-7">
        Kişisel verileriniz, veri sorumlusu sıfatıyla <strong>{owner}</strong> tarafından işlenir. Bu sitedeki
        iletişim formu dışında veri toplanmaz.
      </p>

      <h2 className="mt-8 text-xl font-semibold">İşlenen kişisel veriler</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6 leading-7">
        <li>Ad ve soyad (forma yazdığınız ad)</li>
        <li>E-posta adresi</li>
        <li>Mesajınızın içeriği</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">İşleme amacı ve hukuki sebep</h2>
      <p className="mt-2 leading-7">
        Verileriniz yalnızca gönderdiğiniz mesaja yanıt verebilmek ve sizinle iletişim kurmak amacıyla işlenir.
        Hukuki sebep, KVKK madde 5/2-f uyarınca, ilgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla
        veri sorumlusunun meşru menfaatidir. Verileriniz pazarlama ya da profil çıkarma amacıyla kullanılmaz.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Aktarım</h2>
      <p className="mt-2 leading-7">
        Yeni mesaj bildirimi, site sahibinin e-posta hesabına (Google Gmail) gönderilir ve adınızı ile e-posta adresinizi içerir. Google yurt dışında bulunur. Mesaj içeriğiniz bunun dışında üçüncü kişilerle paylaşılmaz. Sitenin çalışması için kullanılan barındırma ve altyapı hizmet
        sağlayıcıları, teknik gereklilik nedeniyle verilere erişebilir ve bu sağlayıcılar yurt dışında bulunabilir.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Saklama süresi</h2>
      <p className="mt-2 leading-7">
        Mesajlarınız, alındığı tarihten itibaren en fazla 12 ay saklanır ve ardından otomatik olarak silinir. Bildirim e-postaları da en geç 12 ay içinde silinir. Daha önce silinmesini
        isterseniz aşağıdaki başvuru yoluyla talep edebilirsiniz.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Çerezler</h2>
      <p className="mt-2 leading-7">
        Bu sitede reklam, analitik ya da takip amaçlı çerez kullanılmaz. Bot doğrulama hizmeti yalnızca iletişim sayfasında yüklenir (aşağıya bakınız).
      </p>

      <h2 className="mt-8 text-xl font-semibold">Bot doğrulaması (Cloudflare Turnstile)</h2>
      <p className="mt-2 leading-7">
        İletişim formunun otomatik programlarca kötüye kullanılmasını önlemek için Cloudflare, Inc. tarafından
        sunulan Turnstile hizmeti kullanılır. İletişim sayfasını açtığınızda tarayıcınız Cloudflare ile
        iletişime geçer ve Cloudflare, sizin bir insan olduğunuzu doğrulamak için IP adresiniz ve tarayıcı
        bilgileriniz gibi teknik verileri işleyebilir. Cloudflare yurt dışında bulunur. Diğer sayfalar
        Cloudflare ile iletişime geçmez.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Dış bağlantılar</h2>
      <p className="mt-2 leading-7">
        Sitedeki yazı ve profil bağlantıları (Medium, GitHub, LinkedIn) üçüncü taraf sitelere gider. Bağlantıya
        tıklamadığınız sürece bu sitelere sizinle ilgili hiçbir veri gönderilmez, tıkladığınızda ilgili sitenin kendi
        gizlilik politikası geçerlidir. Medium yazılarının başlığı, özeti ve kapak görseli, sunucumuz tarafından Medium&apos;un
        herkese açık besleme adresinden alınır ve ziyaretçi bilgisi içermez. Kapak görselleri tarayıcınıza Medium&apos;dan değil, sunucumuz üzerinden iletilir.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Haklarınız</h2>
      <p className="mt-2 leading-7">KVKK madde 11 uyarınca şu haklara sahipsiniz:</p>
      <ul className="mt-2 list-disc space-y-1 pl-6 leading-7">
        <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme</li>
        <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme</li>
        <li>Eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme</li>
        <li>Verilerin silinmesini veya yok edilmesini isteme</li>
        <li>Düzeltme ve silme işlemlerinin, verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme</li>
        <li>İşlenen verilerin otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme</li>
        <li>Kanuna aykırı işlenmesi nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
      </ul>
      <p className="mt-4 leading-7">
        Bu haklarınızı kullanmak için <a href="/contact" className="text-accent underline underline-offset-2">iletişim sayfasındaki</a>{" "}
        form üzerinden başvurabilirsiniz. Başvurunuz en geç 30 gün içinde yanıtlanır.
      </p>
    </article>
  );
}
