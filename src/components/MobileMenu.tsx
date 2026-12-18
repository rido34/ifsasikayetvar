"use client";
import Link from "next/link";
import { useState } from "react";
import LogoutForm from "./LogoutForm";
import SearchBox from "./SearchBox";

const adminLinks = [
  ["▦", "Kontrol kokpiti", "/admin/ozet"],
  ["📺", "İFŞA TV yönetimi", "/admin/tv"],
  ["◉", "Onay bekleyen", "/admin?sekme=bekleyen"],
  ["☷", "Tüm şikâyetler", "/admin?sekme=tumu"],
  ["⚑", "Bildirimler ve itirazlar", "/admin?sekme=bildirimler"],
  ["⊖", "Kaldırma talepleri", "/admin?sekme=kaldirma"],
  ["⚠", "Dikkat ve güvenlik", "/admin?sekme=dikkat"],
  ["♙", "Üyeler ve e-posta", "/admin/uyeler"],
  ["▣", "Firma hesapları", "/admin/firmalar"],
  ["◇", "Firma başvuruları", "/admin?sekme=sahiplenme"],
  ["₺", "Cüzdan ve ödemeler", "/admin/cuzdan"],
  ["✧", "Firma paketleri", "/admin?sekme=firmapremium"],
  ["✓", "Mavi tik başvuruları", "/admin?sekme=mavitik"],
  ["▧", "Reklam yönetimi", "/admin/reklam"],
  ["▥", "Reklam istatistikleri", "/admin/reklam/istatistik"],
  ["✉", "Reklam başvuruları", "/admin/reklam/basvurular"],
  ["▣", "Firma reklam talepleri", "/admin/reklam/firma-basvurulari"],
  ["✦", "Şikâyet tanıtımı", "/admin?sekme=tanitim"],
  ["✉", "Gelen mesajlar", "/admin?sekme=iletisim"],
  ["↗", "Firma e-posta kayıtları", "/admin?sekme=firmaeposta"],
  ["◉", "Toplu duyurular", "/admin?sekme=duyuru"],
  ["♡", "Öncelikli destek", "/admin?sekme=destek"],
  ["≡", "İşlem geçmişi", "/admin?sekme=kayitlar"],
  ["⌁", "Günlük sistem raporu", "/admin?sekme=rapor"],
  ["▧", "Örnek içerik yönetimi", "/admin?sekme=ornekler"],
] as const;

export default function MobileMenu(props: { loggedIn: boolean; isAdmin: boolean; isCompany: boolean; unread?: number }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="ifsa-header-actions" data-testid="mobile-primary-actions">
      <Link href="/dikkat" className="ifsa-action ifsa-action-tool" aria-label="Numara ve IBAN sorgulama"><span className="ifsa-tool-art" aria-hidden="true">🔎</span><span><span className="hidden sm:inline">Numara / IBAN Sorgula</span><span className="sm:hidden">Numara/IBAN</span></span></Link>
      <Link href="/dilekce" className="ifsa-action ifsa-action-tool" aria-label="Dilekçe oluştur"><span className="ifsa-tool-art" aria-hidden="true">📄</span><span><span className="hidden sm:inline">Dilekçe Oluştur</span><span className="sm:hidden">Dilekçe</span></span></Link>
      <Link href="/tv" className="ifsa-action ifsa-action-tv" aria-label="İFŞA TV">
        <svg className="ifsa-tv-art" viewBox="0 0 48 40" aria-hidden="true"><path d="M15 7 8 2M33 7l7-5" /><rect className="ifsa-tv-screen" x="3" y="8" width="42" height="28" rx="7" /><path className="ifsa-tv-play" d="m21 15 12 7-12 7z" /></svg>
        <span>İFŞA TV</span>
      </Link>
      <Link href="/sikayet-yaz" className="ifsa-action ifsa-action-complaint" aria-label="Şikâyet Yaz">
        <span className="ifsa-complaint-art" aria-hidden="true">✎</span>
        <span>Şikâyet Yaz</span>
      </Link>
      <div className="ifsa-member-float">
        <button type="button" className="ifsa-action ifsa-action-member relative" aria-label="Üye Ol ve hesap seçenekleri" aria-expanded={open} aria-controls="mobile-account-menu" data-testid="mobile-menu-toggle" onClick={() => setOpen(!open)}>
          <span className="ifsa-member-art" aria-hidden="true">👤</span>
          <span>Üye Ol</span>
          {!!props.unread && <span className="ifsa-member-unread" aria-label={props.unread + " okunmamış bildirim"} />}
        </button>
        {open && (
          <div id="mobile-account-menu" className="ifsa-member-menu max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_50px_rgba(15,23,42,.2)]" data-testid="mobile-menu">
            {props.isAdmin ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div><p className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600">İFŞA yönetim</p><p className="font-black text-slate-900">Hızlı yönetim menüsü</p></div>
                  <Link href="/" onClick={close} className="text-xs font-bold text-indigo-700">Siteyi aç ↗</Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {adminLinks.map(([icon, label, href]) => <Link key={href} href={href} onClick={close} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50"><span className="text-lg text-indigo-600">{icon}</span><span>{label}</span></Link>)}
                </div>
                <div className="mt-3 border-t border-slate-100 pt-2"><LogoutForm buttonClassName="py-2 text-left text-sm text-slate-500" /></div>
              </>
            ) : (
              <>
                <div className="mb-3"><SearchBox onNavigate={close} /></div>
                <div className="grid gap-1 text-base font-medium" onClick={(e) => {
                  if ((e.target as HTMLElement).closest("form[action='/api/cikis'], [data-testid='logout-form']")) return;
                  close();
                }}>
                  <Link href="/sikayet-yaz" className="btn-primary mb-2">Şikayet Yaz</Link>
                  <Link href="/gundem" className="py-2 font-bold">📰 Tüketici gündemi</Link>
                  <Link href="/blog" className="py-2 font-bold">✍️ Blog</Link>
                  <Link href="/tv" className="py-2 font-bold">📺 İFŞA TV</Link>
                  <Link href="/sikayetler" className="py-2">Şikayetler</Link>
                  <Link href="/firmalar" className="py-2">Firmalar</Link>
                  <Link href="/karsilastir" className="py-2">⚖️ Firma karşılaştır</Link>
                  <Link href="/asistan" className="py-2">🧭 Tüketici asistanı</Link>
                  <Link href="/kategoriler" className="py-2">Kategoriler</Link>
                  <Link href="/dikkat" className="py-2 font-semibold text-rose-600">⚠️ Dikkat listesi</Link>
                  <Link href="/paketler" className="py-2">Paketler</Link>
                  <Link href="/yardim" className="py-2">Yardım</Link>
                  <Link href="/iletisim" className="py-2">İletişim</Link>
                  {props.loggedIn ? <><Link href="/profil" className="py-2">Profilim{!!props.unread && <span className="ml-2 rounded-full bg-rose-500 px-2 text-xs font-bold text-white">{props.unread > 9 ? "9+" : props.unread} yeni</span>}</Link>{props.isCompany && <Link href="/firma-paneli" className="py-2">Firma Paneli</Link>}<LogoutForm buttonClassName="py-2 text-left text-slate-500" /></> : <><Link href="/giris" className="py-2">Giriş Yap</Link><Link href="/kayit" className="py-2">Üye Ol</Link></>}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
