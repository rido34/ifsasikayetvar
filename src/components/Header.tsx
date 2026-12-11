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
      <div className="mx-auto max-w-[1440px] px-2 py-2 md:px-4">
        <div className="ifsa-banner-desktop">
          <img src="/848A4EFE-52B2-469F-8576-996E32A04E72.png" alt="İFŞA Şikayetvar — Film İzle, İFŞA TV, Şikâyet Yaz, Üye Ol veya Giriş Yap" />
          <Link href="/tv/film-izle" className="ifsa-banner-hit ifsa-banner-film" aria-label="Film İzle" />
          <Link href="/tv" className="ifsa-banner-hit ifsa-banner-tv" aria-label="İFŞA TV" />
          <Link href="/sikayet-yaz" className="ifsa-banner-hit ifsa-banner-complaint" aria-label="Şikâyet Yaz" />
          <Link href={user ? "/profil" : "/giris"} className="ifsa-banner-hit ifsa-banner-member" aria-label={user ? "Hesabım" : "Üye Ol / Giriş Yap"}>
            {!!unread && <span className="ifsa-banner-unread" aria-label={unread+" okunmamış bildirim"} />}
          </Link>
        </div>
        <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
      </div>
    </header>
  );
}
