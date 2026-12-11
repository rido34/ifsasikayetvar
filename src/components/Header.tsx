import Link from "next/link";
import { currentUser } from "@/lib/session";
import MobileMenu from "./MobileMenu";
import { db } from "@/lib/db";
import { remindIfExpiring } from "@/lib/verified-server";

export default async function Header() {
  const user = await currentUser();
  if (user?.verifiedUntil) await remindIfExpiring({ id: user.id, verifiedUntil: user.verifiedUntil, verifiedNoticeFor: user.verifiedNoticeFor });
  const unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  return (
    <header className="relative z-40 border-b border-slate-200 bg-white shadow-[0_4px_18px_rgba(15,23,42,.06)]">
      <div className="mx-auto w-full max-w-[1440px] px-0">
        <MobileMenu unread={unread} loggedIn={!!user} isAdmin={user?.role === "ADMIN"} isCompany={!!user?.companyId} />
      </div>
    </header>
  );
}
