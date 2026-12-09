import { CONTACT_PUBLIC_EMAIL, SUPPORT_EMAIL } from "@/config/site";
import ContactForm from "@/components/forms/ContactForm";
import SocialLinks from "@/components/SocialLinks";
import { currentUser } from "@/lib/session";
import { turnstileSiteKey } from "@/lib/turnstile";
import PageFrame from "@/components/PageFrame";

export const dynamic = "force-dynamic";
export const metadata = { title: "İletişim", description: "İfşa Şikayetvar ile iletişime geçin: soru, öneri, şikayet ve destek talepleriniz için mesaj gönderin." };

export default async function Contact() {
  const user = await currentUser();
  return (
    <PageFrame page="contact">
      <h1 className="text-3xl font-extrabold">İletişim</h1>
      <p className="mt-2 text-sm text-slate-600">
        Soru, öneri veya sorunlarınız için formu doldurun. Mesajınız yöneticilere iletilir. Doğrudan yazmak isterseniz:{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-700">{SUPPORT_EMAIL}</a>
        {" "}veya{" "}
        <a href={`mailto:${CONTACT_PUBLIC_EMAIL}`} className="font-semibold text-brand-700">{CONTACT_PUBLIC_EMAIL}</a>.
        Bir şikayetin kaldırılmasını istiyorsanız <a href="/icerik-kaldirma" className="font-semibold text-brand-700">İçerik Kaldırma Talebi</a> formunu kullanın.
      </p>
      <div className="mt-5">
        <div className="mb-2 text-sm font-semibold text-slate-700">Sosyal medya</div>
        <SocialLinks />
      </div>
      <div className="mt-6"><ContactForm siteKey={turnstileSiteKey()} defaultName={user?.name} defaultEmail={user?.email} /></div>
    </PageFrame>
  );
}
