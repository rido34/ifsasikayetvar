import Link from "next/link";
import { CONTACT_PUBLIC_EMAIL, SITE_NAME, SITE_TAGLINE, SUPPORT_EMAIL } from "@/config/site";
import SiteWordmark from "./SiteWordmark";
import SocialLinks from "./SocialLinks";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Link href="/" aria-label="İFŞA ana sayfa" className="inline-flex rounded-xl outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-600"><span className="text-lg font-extrabold"><SiteWordmark /></span></Link>
          <p className="mt-2 text-sm text-slate-500">{SITE_TAGLINE}</p>
          <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-slate-500">Sosyal medyalarımız</p>
          <SocialLinks className="mt-2 flex-wrap" />
          <div className="mt-3 flex flex-col gap-1 text-xs font-semibold text-brand-700">
            <a href="https://www.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" className="hover:underline">Ana web sitemiz ↗</a>
            <a href="https://blog.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" className="hover:underline">Blog ↗</a>
            {/* Linktree profile */}
            <a href="https://linktr.ee/ifsasikayetvar" target="_blank" rel="noopener noreferrer" className="hover:underline">Linktree ↗</a>
          </div>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-semibold">Platform</div>
          <ul className="space-y-1.5 text-slate-600">
            <li><Link href="/sikayetler">Şikayetler</Link></li>
            <li><Link href="/firmalar">Firmalar</Link></li>
            <li><Link href="/siralamalar">Sıralamalar</Link></li>
            <li><Link href="/kategoriler">Kategoriler</Link></li>
            <li><Link href="/sikayet-yaz">Şikayet Yaz</Link></li>
            <li><Link href="/dikkat">Dikkat Listesi (şüpheli numara/IBAN)</Link></li>
            <li><Link href="/haftalik">Haftalık En Çok Şikayet Edilenler</Link></li>
            <li><Link href="/paketler">Firma Paketleri (Standart / Profesyonel / Kurumsal)</Link></li>
            <li><Link href="/mavi-tik">Doğrulanmış Üye (Mavi Tik)</Link></li>
            <li><Link href="/yardim">Yardım / SSS</Link></li>
            <li><Link href="/iletisim">İletişim</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-semibold">Yasal</div>
          <ul className="space-y-1.5 text-slate-600">
            <li><Link href="/yasal/kvkk">KVKK Aydınlatma Metni</Link></li>
            <li><Link href="/yasal/gizlilik">Gizlilik Politikası</Link></li>
            <li><Link href="/yasal/kullanim-kosullari">Kullanım Koşulları</Link></li>
            <li><Link href="/yasal/cerez-politikasi">Çerez Politikası</Link></li>
            <li><Link href="/icerik-kaldirma">İçerik Kaldırma Talebi</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 font-semibold">İletişim</div>
          <ul className="space-y-1">
            <li><a href={`mailto:${SUPPORT_EMAIL}`} className="break-all text-brand-700">{SUPPORT_EMAIL}</a></li>
            <li><a href={`mailto:${CONTACT_PUBLIC_EMAIL}`} className="break-all text-brand-700">{CONTACT_PUBLIC_EMAIL}</a></li>
          </ul>
          <div className="mt-1"><Link href="/iletisim" className="text-brand-700">İletişim formu →</Link></div>
          <p className="mt-3 text-xs text-slate-500">
            {SITE_NAME}, 5651 sayılı Kanun kapsamında yer sağlayıcıdır. Şikayetler kullanıcılar tarafından yazılır ve
            yayından önce moderasyondan geçer.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-100 px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="text-xs text-slate-400">© {new Date().getFullYear()} {SITE_NAME}</div>
        </div>
      </div>
    </footer>
  );
}
