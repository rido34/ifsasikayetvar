"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import LogoutForm from "./LogoutForm";
import SearchBox from "./SearchBox";

const linkClass =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500";

function MenuLink({ href, children, onClick, accent = false }: {
  href: string;
  children: React.ReactNode;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`${linkClass} ${accent ? "bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800" : "bg-white"}`}
    >
      {children}
    </Link>
  );
}

export default function MobileMenu(props: { loggedIn: boolean; isAdmin: boolean; isCompany: boolean; unread?: number }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div className="ml-auto md:hidden">
      <button
        type="button"
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        data-testid="mobile-menu-toggle"
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-xl font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        {open ? "×" : "☰"}
        {!!props.unread && !open && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" data-testid="unread-dot" />}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Menüyü kapat"
            onClick={close}
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <section
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Ana menü"
            data-testid="mobile-menu"
            className="fixed inset-x-0 top-16 z-50 flex max-h-[calc(100dvh-4rem)] flex-col overflow-hidden border-t border-slate-200 bg-slate-50 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">İFŞA ŞİKAYETVAR</p>
                <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900">Menü</h2>
              </div>
              <button type="button" onClick={close} aria-label="Menüyü kapat" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-2xl leading-none text-slate-600 hover:bg-slate-200">×</button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
              <div className="mb-3 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
                <SearchBox onNavigate={close} />
              </div>

              <Link
                href="/sikayet-yaz"
                onClick={close}
                className="mb-5 flex min-h-14 items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-3 text-base font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-700 hover:to-emerald-600"
              >
                <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-xl">＋</span> Şikâyet Yaz</span>
                <span aria-hidden="true" className="text-xl">›</span>
              </Link>

              <div className="mb-4">
                <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Gündem ve keşfet</p>
                <div className="grid grid-cols-2 gap-2">
                  <MenuLink href="/canli" onClick={close} accent><span className="text-rose-600">●</span> Canlı şikâyetler</MenuLink>
                  <MenuLink href="/gundem" onClick={close}>📰 Tüketici gündemi</MenuLink>
                  <MenuLink href="/tv" onClick={close}>📺 İFŞA TV</MenuLink>
                  <MenuLink href="/sikayetler" onClick={close}>▤ Şikâyetler</MenuLink>
                </div>
              </div>

              <div className="mb-4">
                <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Firmalar ve tüketici araçları</p>
                <div className="grid grid-cols-2 gap-2">
                  <MenuLink href="/firmalar" onClick={close}>▦ Firmalar</MenuLink>
                  <MenuLink href="/karsilastir" onClick={close}>⚖️ Firma karşılaştır</MenuLink>
                  <MenuLink href="/asistan" onClick={close}>🧭 Tüketici asistanı</MenuLink>
                  <MenuLink href="/siralamalar" onClick={close}>↗ Sıralamalar</MenuLink>
                  <MenuLink href="/kategoriler" onClick={close}>▧ Kategoriler</MenuLink>
                  <MenuLink href="/dikkat" onClick={close} accent>⚠️ Dikkat listesi</MenuLink>
                </div>
              </div>

              <div className="mb-4">
                <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Destek ve bilgi</p>
                <div className="grid grid-cols-2 gap-2">
                  <MenuLink href="/paketler" onClick={close}>✦ Paketler</MenuLink>
                  <MenuLink href="/yardim" onClick={close}>? Yardım merkezi</MenuLink>
                  <MenuLink href="/iletisim" onClick={close}>✉ İletişim</MenuLink>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3">
                <p className="mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Hesabım</p>
                {props.loggedIn ? (
                  <div className="grid gap-1" onClick={(event) => {
                    if ((event.target as HTMLElement).closest("form[action='/api/cikis'], [data-testid='logout-form']")) return;
                    close();
                  }}>
                    <MenuLink href="/profil" onClick={close}>👤 Profilim {!!props.unread && <span className="ml-auto rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">{props.unread > 9 ? "9+" : props.unread} yeni</span>}</MenuLink>
                    {props.isCompany && <MenuLink href="/firma-paneli" onClick={close}>▣ Firma paneli</MenuLink>}
                    {props.isAdmin && <MenuLink href="/admin" onClick={close}>⚙ Yönetim paneli</MenuLink>}
                    <div className="px-3 pt-1"><LogoutForm buttonClassName="w-full justify-start py-2 text-sm font-semibold text-slate-500 hover:text-rose-700" /></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <MenuLink href="/giris" onClick={close}>Giriş Yap</MenuLink>
                    <Link href="/kayit" onClick={close} className="flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white hover:bg-slate-700">Üye Ol</Link>
                  </div>
                )}
              </div>
              <p className="mt-4 text-center text-xs text-slate-400">Sorununu paylaş, sesin duyulsun.</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
