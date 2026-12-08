import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_PUBLIC_EMAIL, SUPPORT_EMAIL, SITE_NAME, appUrl } from "@/config/site";
import ContactForm from "@/components/forms/ContactForm";
import SocialLinks from "@/components/SocialLinks";
import { currentUser } from "@/lib/session";
import { turnstileSiteKey } from "@/lib/turnstile";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";
const title = "İFŞA ŞİKAYETVAR İletişim | Destek ve İletişim Merkezi";
const description = "İFŞA ŞİKAYETVAR iletişim ve destek merkezi. Soru, öneri, teknik destek, iş birliği ve içerik kaldırma talepleriniz için bize ulaşın.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/iletisim", languages: { "tr-TR": "/iletisim", "x-default": "/iletisim" } },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title,
    description,
    url: "/iletisim",
    locale: "tr_TR",
  },
};

const topics = [
  { icon: "✉️", title: "Genel iletişim", body: "Soru, öneri ve platform hakkındaki görüşlerinizi bize iletin." },
  { icon: "🛠️", title: "Teknik destek", body: "Hesap, giriş, bildirim veya site kullanımıyla ilgili sorunlarınızı bildirin." },
  { icon: "🤝", title: "İş birliği ve kurumsal talepler", body: "Marka, basın ve iş birliği talepleriniz için iletişim kurun." },
];

export default async function Contact() {
  const user = await currentUser();
  const base = appUrl().replace(/\/$/, "");
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-slate-50">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: title,
        description,
        url: `${base}/iletisim`,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: base },
        mainEntity: {
          "@type": "Organization",
          name: SITE_NAME,
          url: base,
          email: SUPPORT_EMAIL,
          contactPoint: [
            { "@type": "ContactPoint", contactType: "customer support", email: SUPPORT_EMAIL, availableLanguage: ["Turkish"] },
            { "@type": "ContactPoint", contactType: "general inquiries", email: CONTACT_PUBLIC_EMAIL, availableLanguage: ["Turkish"] },
          ],
        },
      }} />
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-rose-200/40 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-72 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl" />
      <div className="relative mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <nav aria-label="Ekmek kırıntısı" className="mb-6 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-indigo-700">Ana sayfa</Link><span className="mx-2">/</span><span aria-current="page" className="text-slate-700">İletişim</span>
        </nav>
        <header className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#17132e] via-[#29205b] to-[#14586b] px-6 py-9 text-white shadow-xl shadow-indigo-950/10 sm:px-10 sm:py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-rose-100">İFŞA ŞİKAYETVAR · RESMÎ İLETİŞİM</span>
          <h1 className="mt-5 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">İFŞA ŞİKAYETVAR İletişim ve Destek Merkezi</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">Bize ulaşın. Sorularınızı, önerilerinizi ve platformla ilgili destek taleplerinizi ilgili ekibe iletin. Mesajınızı dikkatle inceleyebilmemiz için aşağıdaki formu kullanabilirsiniz.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#iletisim-formu" className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-indigo-950 shadow-lg transition hover:bg-indigo-50">Mesaj gönder <span className="ml-2">↓</span></a>
            <Link href="/sikayet-yaz" className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">Şikâyet yaz</Link>
          </div>
        </header>

        <section className="mt-7 grid gap-3 md:grid-cols-3" aria-label="İletişim konuları">
          {topics.map((topic) => <article key={topic.title} className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm"><span className="text-2xl" aria-hidden="true">{topic.icon}</span><h2 className="mt-3 font-extrabold text-slate-900">{topic.title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{topic.body}</p></article>)}
        </section>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)]">
          <section id="iletisim-formu" className="scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-5"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-rose-700">BİZE YAZIN</p><h2 className="mt-2 text-2xl font-black text-slate-950">Mesajınızı iletin</h2><p className="mt-2 text-sm leading-6 text-slate-600">Lütfen konuyu ve yaşadığınız durumu mümkün olduğunca açık anlatın. Mesajınız ilgili yöneticilere iletilir.</p></div>
            <ContactForm siteKey={turnstileSiteKey()} defaultName={user?.name} defaultEmail={user?.email} />
          </section>
          <aside className="space-y-4">
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-extrabold text-slate-950">E-posta ile ulaşın</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Formu kullanmak istemezseniz bize doğrudan e-posta gönderebilirsiniz.</p>
              <div className="mt-4 space-y-3">
                <div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Destek</p><a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 block break-all text-sm font-bold text-indigo-700 hover:underline">{SUPPORT_EMAIL}</a></div>
                <div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Genel iletişim</p><a href={`mailto:${CONTACT_PUBLIC_EMAIL}`} className="mt-1 block break-all text-sm font-bold text-indigo-700 hover:underline">{CONTACT_PUBLIC_EMAIL}</a></div>
              </div>
            </section>
            <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
              <h2 className="font-extrabold text-amber-950">İçerik kaldırma talebiniz mi var?</h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">Yayındaki bir içerikle ilgili kaldırma veya düzeltme talebiniz için özel başvuru sayfamızı kullanın.</p>
              <Link href="/icerik-kaldirma" className="mt-4 inline-flex font-bold text-amber-950 underline underline-offset-4">İçerik kaldırma başvurusu →</Link>
            </section>
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-extrabold text-slate-950">Sosyal medyada bizi bulun</h2>
              <p className="mt-2 text-sm text-slate-600">Duyurular ve güncel paylaşımlar için resmî hesaplarımızı takip edin.</p>
              <SocialLinks className="mt-4 flex-wrap gap-2" showLabels />
            </section>
          </aside>
        </div>
        <p className="mx-auto mt-7 max-w-3xl text-center text-xs leading-5 text-slate-500">Gizliliğiniz bizim için önemlidir. Mesaj formuna şifre, kart bilgisi veya gereksiz hassas kişisel veri yazmayın. Şikâyet paylaşmak için <Link href="/sikayet-yaz" className="font-semibold text-indigo-700 underline">Şikâyet Yaz</Link> sayfasını kullanabilirsiniz.</p>
      </div>
    </div>
  );
}
