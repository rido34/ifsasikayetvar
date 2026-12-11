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
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" aria-label={SITE_NAME} className="flex min-w-0 shrink items-center"><SiteWordmark className="text-[1.05rem] font-extrabold sm:text-xl" /></Link>
        <nav className="ml-4 hidden items-center gap-4 text-sm font-medium text-slate-600 xl:flex">
          <Link href="/sikayetler" className="hover:text-slate-900">Şikayetler</Link>
          <Link href="/canli" className="font-semibold text-rose-600 hover:text-rose-700">● Canlı</Link>
          <Link href="/gundem" className="hover:text-slate-900">Tüketici Gündemi</Link>
          <Link href="/tv/film-izle" aria-label="Film izle" className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-300 px-3 py-2 font-black text-slate-950 shadow-[0_0_10px_rgba(251,191,36,.55),0_0_22px_rgba(245,158,11,.3)] ring-1 ring-amber-200 transition hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(251,191,36,.7),0_0_30px_rgba(245,158,11,.45)]"><span className="grid h-5 w-5 place-items-center rounded-md bg-slate-950 text-[10px] text-amber-300">▶</span>Film İzle</Link>
          <Link href="/tv" aria-label="İFŞA TV yayın merkezi" className="inline-flex animate-pulse items-center gap-2 rounded-full border border-rose-300 bg-gradient-to-r from-rose-100 via-red-100 to-rose-100 px-3 py-2 font-black text-rose-700 shadow-[0_0_10px_rgba(244,63,94,.45),0_0_22px_rgba(220,38,38,.25)] ring-1 ring-rose-200 transition hover:-translate-y-0.5 hover:border-rose-500 hover:shadow-[0_0_16px_rgba(244,63,94,.65),0_0_30px_rgba(220,38,38,.4)]"><span className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-red-600 to-rose-700 text-[10px] text-white">▶</span>İFŞA TV</Link>
          <Link href="/firmalar" className="hover:text-slate-900">Firmalar</Link>
          <Link href="/karsilastir" className="hover:text-slate-900">Karşılaştır</Link>
          <Link href="/asistan" className="hover:text-slate-900">Tüketici Asistanı</Link>
          <Link href="/siralamalar" className="hover:text-slate-900">Sıralamalar</Link>
          <Link href="/kategoriler" className="hover:text-slate-900">Kategoriler</Link>
          <Link href="/dikkat" className="font-semibold text-rose-600 hover:text-rose-700">⚠️ Dikkat</Link>
          <Link href="/paketler" className="hover:text-slate-900" data-testid="nav-paketler">Paketler</Link>
          <Link href="/yardim" className="hover:text-slate-900">Yardım</Link>
          <Link href="/iletisim" className="hidden hover:text-slate-900 2xl:inline">İletişim</Link>
        </nav>
        <div className="ml-auto hidden 2xl:block"><SearchBox inputClassName="input w-56 py-2" /></div>
        <div className="ml-auto hidden items-center gap-2 md:flex xl:ml-0" data-testid="desktop-nav">
          {user ? (
            <>
              {user.role === "ADMIN" && <Link href="/admin" className="btn-outline py-2">Yönetim</Link>}
              {user.companyId && <Link href="/firma-paneli" className="btn-outline py-2">Firma Paneli</Link>}
              <Link href="/profil" className="btn-outline relative py-2">👤 {user.name.split(" ")[0]}{unread > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white" data-testid="unread-badge">{unread > 9 ? "9+" : unread}</span>}</Link>
              <LogoutForm buttonClassName="text-sm text-slate-500 hover:text-slate-900 px-2" />
            </>
          ) : (
            <><Link href="/giris" className="btn-outline py-2">Giriş Yap</Link><Link href="/kayit" className="btn-outline py-2">Üye Ol</Link></>
          )}
          <Link href="/sikayet-yaz" className="btn-primary py-2">Şikayet Yaz</Link>
        </div>
        <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
      </div>
    </header>
  );
}
