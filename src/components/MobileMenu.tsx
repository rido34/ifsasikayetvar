"use client";
import Link from "next/link";
import { useState } from "react";
import LogoutForm from "./LogoutForm";
import SearchBox from "./SearchBox";

export default function MobileMenu(props: { loggedIn: boolean; isAdmin: boolean; isCompany: boolean; unread?: number }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="ml-auto md:hidden">
      <button type="button" aria-label="Menü" aria-expanded={open} data-testid="mobile-menu-toggle" onClick={() => setOpen(!open)} className="relative rounded-lg border border-slate-300 px-3 py-2 text-lg">☰{!!props.unread && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" data-testid="unread-dot" />}</button>
      {open && (
        <div className="absolute inset-x-0 top-16 z-50 border-b border-slate-200 bg-white p-4 shadow-lg" data-testid="mobile-menu">
          <div className="mb-3"><SearchBox onNavigate={close} /></div>
          <div className="grid gap-1 text-base font-medium" onClick={(e) => {
            if ((e.target as HTMLElement).closest("form[action='/api/cikis'], [data-testid='logout-form']")) return;
            close();
          }}>
            <Link href="/sikayet-yaz" className="btn-primary mb-2">Şikayet Yaz</Link>
            <Link href="/canli" className="py-2 font-bold text-rose-600">● Canlı şikâyetler</Link>
            <Link href="/gundem" className="py-2 font-bold">📰 Tüketici gündemi</Link>
            <Link href="/tv" className="py-2 font-bold">📺 İFŞA TV</Link>
            <Link href="/sikayetler" className="py-2">Şikayetler</Link>
            <Link href="/firmalar" className="py-2">Firmalar</Link>
            <Link href="/karsilastir" className="py-2">⚖️ Firma karşılaştır</Link>
            <Link href="/asistan" className="py-2">🧭 Tüketici asistanı</Link>
            <Link href="/siralamalar" className="py-2">Sıralamalar</Link>
            <Link href="/kategoriler" className="py-2">Kategoriler</Link>
            <Link href="/dikkat" className="py-2 font-semibold text-rose-600">⚠️ Dikkat listesi</Link>
            <Link href="/paketler" className="py-2">Paketler</Link>
            <Link href="/yardim" className="py-2">Yardım</Link>
            <Link href="/iletisim" className="py-2">İletişim</Link>
            {props.loggedIn ? (
              <>
                <Link href="/profil" className="py-2">Profilim{!!props.unread && <span className="ml-2 rounded-full bg-rose-500 px-2 text-xs font-bold text-white">{props.unread > 9 ? "9+" : props.unread} yeni</span>}</Link>
                {props.isCompany && <Link href="/firma-paneli" className="py-2">Firma Paneli</Link>}
                {props.isAdmin && <Link href="/admin" className="py-2">Yönetim Paneli</Link>}
                <LogoutForm buttonClassName="py-2 text-left text-slate-500" />
              </>
            ) : (
              <><Link href="/giris" className="py-2">Giriş Yap</Link><Link href="/kayit" className="py-2">Üye Ol</Link></>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
