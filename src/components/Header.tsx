import Link from "next/link";
import { SITE_NAME } from "@/config/site";
import { currentUser } from "@/lib/session";
import MobileMenu from "./MobileMenu";
import { db } from "@/lib/db";
import LogoutForm from "./LogoutForm";
import SiteWordmark from "./SiteWordmark";
import SearchBox from "./SearchBox";
import { remindIfExpiring } from "@/lib/verified-server";

export default async function Header() {
  const user = await currentUser();
  if (user?.verifiedUntil) await remindIfExpiring({ id: user.id, verifiedUntil: user.verifiedUntil, verifiedNoticeFor: user.verifiedNoticeFor });
  const unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-[0_4px_18px_rgba(15,23,42,.06)] backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 md:flex-nowrap md:px-4 md:py-0">
        <Link href="/" aria-label={SITE_NAME} className="relative z-10 flex w-full min-w-0 items-center md:w-auto md:flex-none">
          <SiteWordmark className="text-xl font-extrabold sm:text-xl" />
        </Link>
        <nav className="ml-2 hidden min-w-0 flex-1 items-center gap-2 whitespace-nowrap text-xs font-medium text-slate-600 xl:flex">
          <Link href="/sikayetler" className="hover:text-slate-900">Şikayetler</Link>
          <Link href="/canli" className="font-semibold text-rose-600 hover:text-rose-700">● Canlı</Link>
          <Link href="/gundem" className="hover:text-slate-900">Tüketici Gündemi</Link>
          <Link href="/tv/film-izle" aria-label="Film izle" className="relative inline-flex flex-none items-center gap-3 rounded-full border-2 border-yellow-100/90 bg-gradient-to-r from-[#d6ad32] via-[#f5d34b] to-[#d9aa27] px-6 py-2.5 text-[1.05rem] font-black tracking-tight text-[#211700] shadow-[0_0_5px_2px_rgba(255,231,143,.9),0_0_18px_5px_rgba(245,190,45,.65),0_0_34px_rgba(245,158,11,.35),inset_0_1px_3px_rgba(255,255,255,.8),inset_0_-2px_5px_rgba(120,75,0,.25)] ring-1 ring-amber-300/70 transition hover:-translate-y-0.5 hover:shadow-[0_0_8px_3px_rgba(255,231,143,1),0_0_24px_7px_rgba(245,190,45,.8)]"><span className="text-[1.35rem] leading-none">🍿</span><span>Film İzle</span></Link>
          <Link href="/tv" aria-label="İFŞA TV yayın merkezi" className="inline-flex flex-none items-center gap-2 rounded-full border border-rose-300 bg-gradient-to-r from-red-600 via-rose-600 to-orange-500 px-4 py-2 font-black text-white shadow-[0_0_10px_rgba(244,63,94,.55),0_0_22px_rgba(220,38,38,.3)] ring-1 ring-rose-200 transition hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(244,63,94,.7),0_0_30px_rgba(220,38,38,.45)]"><span className="text-sm">▶</span>İFŞA TV</Link>
          <Link href="/firmalar" className="hidden hover:text-slate-900 2xl:inline">Firmalar</Link>
          <Link href="/karsilastir" className="hidden hover:text-slate-900 2xl:inline">Karşılaştır</Link>
          <Link href="/asistan" className="hidden hover:text-slate-900 2xl:inline">Tüketici Asistanı</Link>
          <Link href="/siralamalar" className="hidden hover:text-slate-900 2xl:inline">Sıralamalar</Link>
          <Link href="/kategoriler" className="hidden hover:text-slate-900 2xl:inline">Kategoriler</Link>
          <Link href="/dikkat" className="hidden font-semibold text-rose-600 hover:text-rose-700 2xl:inline">⚠️ Dikkat</Link>
          <Link href="/paketler" className="hover:text-slate-900" data-testid="nav-paketler">Paketler</Link>
          <Link href="/yardim" className="hidden hover:text-slate-900 2xl:inline">Yardım</Link>
          <Link href="/iletisim" className="hidden hover:text-slate-900 2xl:inline">İletişim</Link>
        </nav>
        <div className="ml-auto hidden 2xl:block"><SearchBox inputClassName="input w-56 py-2" /></div>
        <div className="ifsa-header-actions hidden md:flex" data-testid="desktop-nav">
          <Link href="/tv/film-izle" className="ifsa-action ifsa-action-film" aria-label="Film İzle">
            <span className="ifsa-action-art ifsa-film-art" aria-hidden="true"><span className="ifsa-clapper">▰</span><span className="ifsa-popcorn">🍿</span></span><span>Film İzle</span>
          </Link>
          <Link href="/tv" className="ifsa-action ifsa-action-tv" aria-label="İFŞA TV">
            <svg className="ifsa-tv-art" viewBox="0 0 64 54" aria-hidden="true"><path d="M19 8 12 1M45 8l7-7" /><rect x="4" y="9" width="56" height="38" rx="8"/><rect className="ifsa-tv-screen" x="9" y="14" width="46" height="28" rx="5"/><path className="ifsa-tv-play" d="m28 21 13 7-13 7z"/><path d="M20 51h24"/></svg><span>İFŞA TV</span>
          </Link>
          <Link href="/sikayet-yaz" className="ifsa-action ifsa-action-complaint" aria-label="Şikâyet Yaz"><span className="ifsa-complaint-art" aria-hidden="true">✎</span><span>Şikâyet Yaz</span></Link>
          <Link href={user ? "/profil" : "/giris"} className="ifsa-action ifsa-action-member" aria-label={user ? "Hesabım" : "Üye Ol / Giriş Yap"}>
            <span className="ifsa-member-art" aria-hidden="true">♙</span><span>{user ? "Hesabım" : <>Üye Ol<br/>Giriş Yap</>}</span>
            {!!unread && <i className="ifsa-member-unread" aria-label={`${unread} okunmamış bildirim`}/>}
          </Link>
        </div>
        <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
      </div>
    </header>
  );
}
