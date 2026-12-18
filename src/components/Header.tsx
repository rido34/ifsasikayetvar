import Link from "next/link";
import MobileMenu from "./MobileMenu";
import SiteWordmark from "./SiteWordmark";
import { currentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { remindIfExpiring } from "@/lib/verified-server";

export default async function Header() {
  const user = await currentUser();
  if (user?.verifiedUntil) await remindIfExpiring({ id: user.id, verifiedUntil: user.verifiedUntil, verifiedNoticeFor: user.verifiedNoticeFor });
  const unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  return (
    <header className="relative z-40 border-b border-slate-200 bg-white shadow-[0_4px_18px_rgba(15,23,42,.06)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-3 py-2 md:flex-row md:items-center md:gap-4 md:px-5">
        <div className="flex w-full min-w-0 items-center justify-between md:w-auto">
          <Link href="/" aria-label="İFŞA Şikayetvar ana sayfa" className="inline-flex min-w-0 shrink items-center rounded-xl outline-none transition-transform duration-200 hover:scale-[1.025] active:scale-95 focus-visible:ring-2 focus-visible:ring-rose-500">
            <SiteWordmark />
          </Link>
          <Link href="/sikayet-yaz" className="ifsa-action ifsa-action-complaint ifsa-mobile-primary-complaint md:hidden" aria-label="Şikâyet Yaz">
            <span className="ifsa-complaint-art" aria-hidden="true">✎</span>
            <span>Şikâyet Yaz</span>
          </Link>
        </div>
        <div className="w-full min-w-0 flex-1 sm:w-auto">
          <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
        </div>
      </div>
    </header>
  );
}
