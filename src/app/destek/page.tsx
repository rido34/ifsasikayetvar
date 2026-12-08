import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { isVerified } from "@/lib/verified";
import { formatDate } from "@/lib/util";
import BlueTick from "@/components/BlueTick";
import SupportForm from "@/components/forms/SupportForm";
import { activeTier, tierRank } from "@/lib/plans";
import { PremiumFirmBadge } from "@/components/PremiumFirm";

export const metadata = { title: "Öncelikli Destek", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Support() {
  const user = await requireUser("/destek");
  const firmTier = user.company ? activeTier(user.company) : null;
  const firmPremium = tierRank(firmTier) >= 2; // Profesyonel+ öncelikli destek
  const active = isVerified(user.verifiedUntil) || firmPremium;
  const tickets = await db.supportTicket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><BlueTick className="h-6 w-6" /> Öncelikli destek</h1>
        {firmPremium && <p className="mt-2" data-testid="support-firm"><PremiumFirmBadge tier={firmTier!} /> <span className="text-sm text-slate-600">{user.company!.name} adına yazıyorsunuz.</span></p>}
        <p className="mt-1 text-sm text-slate-600">Doğrulanmış üyelerin ve Profesyonel / Kurumsal firmaların mesajları yönetim panelinde ayrı bir bölümde, en üstte görünür. Cevap süresi garanti edilmez; cevap verildiğinde sitede bildirim alırsın.</p>
      </div>

      {active ? (
        <section className="card p-5"><SupportForm /></section>
      ) : (
        <section className="card space-y-3 p-5 text-sm" data-testid="support-locked">
          <p>Öncelikli destek, <b>aktif mavi tikli (Doğrulanmış üye)</b> hesaplara ve <b>Profesyonel / Kurumsal firma paketlerine</b> açıktır.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/mavi-tik" className="btn-primary !bg-sky-600 hover:!bg-sky-700">Mavi tik paketini gör</Link>
            {user.companyId && <Link href="/paketler" className="btn-primary !bg-violet-700 hover:!bg-violet-800">Firma paketleri</Link>}
            <Link href="/iletisim" className="btn-outline">Normal iletişim formu</Link>
          </div>
        </section>
      )}

      {tickets.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Mesajların</h2>
          <div className="card divide-y divide-slate-100" data-testid="support-list">
            {tickets.map((t) => (
              <div key={t.id} className="space-y-1.5 p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2"><b>{t.subject}</b><span className="text-xs text-slate-400">{formatDate(t.createdAt)}</span>
                  <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.status === "DONE" ? "bg-brand-100 text-brand-700" : "bg-amber-100 text-amber-800"}`}>{t.status === "DONE" ? "Cevaplandı" : "Bekliyor"}</span></div>
                <p className="whitespace-pre-line break-words text-slate-600">{t.message}</p>
                {t.reply && <div className="rounded-xl bg-sky-50 p-3 text-sky-900"><div className="mb-0.5 text-xs font-bold">Yönetim cevabı</div><p className="whitespace-pre-line break-words">{t.reply}</p></div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
