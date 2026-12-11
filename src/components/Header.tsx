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
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
        <Link href="/" aria-label="İFŞA Şikayetvar ana sayfa" className="mx-auto inline-flex shrink-0 items-center rounded-xl outline-none transition-transform duration-200 hover:scale-[1.025] active:scale-95 focus-visible:ring-2 focus-visible:ring-rose-500 sm:mx-0">
          <SiteWordmark />
        </Link>
        <div className="min-w-0 flex-1 sm:flex sm:justify-end">
          <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
        </div>
      </div>
    </header>
  );
}
