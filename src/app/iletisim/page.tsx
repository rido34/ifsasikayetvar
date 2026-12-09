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
      <section aria-label="İletişim kanalları" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <a href={`mailto:${SUPPORT_EMAIL}`} className="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="text-2xl" aria-hidden>💬</span><h2 className="mt-2 font-extrabold text-slate-900">Genel destek</h2>
          <p className="mt-1 break-all text-sm text-slate-600">{SUPPORT_EMAIL}</p><span className="mt-3 inline-block text-xs font-bold text-emerald-700">E-posta gönder →</span>
        </a>
        <a href={`mailto:${CONTACT_PUBLIC_EMAIL}`} className="group rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="text-2xl" aria-hidden>✉️</span><h2 className="mt-2 font-extrabold text-slate-900">Genel iletişim</h2>
          <p className="mt-1 break-all text-sm text-slate-600">{CONTACT_PUBLIC_EMAIL}</p><span className="mt-3 inline-block text-xs font-bold text-indigo-700">E-posta gönder →</span>
        </a>
        <a href="/icerik-kaldirma" className="group rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="text-2xl" aria-hidden>🛡️</span><h2 className="mt-2 font-extrabold text-slate-900">İçerik talebi</h2>
          <p className="mt-1 text-sm text-slate-600">Kaldırma ve düzeltme başvuruları için özel form.</p><span className="mt-3 inline-block text-xs font-bold text-amber-700">Talep oluştur →</span>
        </a>
      </section>
      <div className="mt-5">
        <div className="mb-2 text-sm font-semibold text-slate-700">Sosyal medya</div>
        <SocialLinks />
      </div>
      <div className="mt-6"><ContactForm siteKey={turnstileSiteKey()} defaultName={user?.name} defaultEmail={user?.email} /></div>
    </PageFrame>
  );
}
