import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { companyStats } from "@/lib/stats";
import { timeAgo } from "@/lib/util";
import LogoUpload from "@/components/forms/LogoUpload";
import CompanyEmailForm from "@/components/forms/CompanyEmailForm";
import FirmPremiumPanel from "@/components/FirmPremiumPanel";
import CompanyAdRequestForm from "@/components/company/CompanyAdRequestForm";
import CompanyAdHistory from "@/components/company/CompanyAdHistory";
import CompanyWalletPanel from "@/components/company/CompanyWalletPanel";
import { companyWallet } from "@/lib/company-wallet";
import { listCompanyOwnAds } from "@/lib/company-ads";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Paneli" };

export default async function CompanyPanel({ searchParams }: { searchParams: Promise<{ sablon?: string; sablonHata?: string; cuzdanOk?: string; cuzdanHata?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("/firma-paneli");
  if (!user.companyId || !user.company) redirect("/profil");
  const [stats, adRequests, wallet, complaints] = await Promise.all([
    companyStats(user.companyId),
    listCompanyOwnAds(user.companyId),
    companyWallet(user.companyId),
    db.complaint.findMany({
      where: { companyId: user.companyId, status: "APPROVED" },
      orderBy: { approvedAt: "desc" },
      include: { replies: { where: { isCompany: true }, select: { id: true }, take: 1 } },
    }),
  ]);
  const waiting = complaints.filter((c) => !c.replies.length);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 id="genel" className="text-2xl font-extrabold">Firma Paneli: {user.company.name}</h1>
      <p className="text-sm text-slate-500"><Link href={`/firma/${user.company.slug}`} className="text-brand-700">Herkese açık firma sayfası →</Link></p>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Toplam", stats.total], ["Cevap bekleyen", waiting.length], ["Cevaplama oranı", `%${stats.responseRate}`], ["Çözülen", stats.resolved]].map(([k, v]) => (
          <div key={k as string} className="card p-4 text-center"><div className="text-2xl font-extrabold">{v}</div><div className="text-xs text-slate-500">{k}</div></div>
        ))}
      </div>
      <div id="paket"><FirmPremiumPanel company={user.company} ok={sp.sablon} err={sp.sablonHata} /></div>
      <div id="cuzdan"><CompanyWalletPanel wallet={wallet} ok={sp.cuzdanOk} error={sp.cuzdanHata} /></div>
      <div id="reklam"><CompanyAdRequestForm /></div>
      <div id="reklam-gecmisi"><CompanyAdHistory items={adRequests} /></div>
      <div id="firma-bilgileri"><LogoUpload name={user.company.name} logoKey={user.company.logoKey} />
      <CompanyEmailForm current={user.company.contactEmail} /></div>
      <h2 id="firmama-gelen" className="mb-3 mt-8 text-lg font-bold">Firmama Gelen Şikâyetler</h2>
      <div className="card divide-y divide-slate-100">
        {complaints.map((c) => (
          <Link key={c.id} href={`/sikayet/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
            <div className="flex-1"><div className="font-semibold">{c.title}</div><div className="text-xs text-slate-400">{timeAgo(c.createdAt)}</div></div>
            {c.resolved ? <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700">Çözüldü</span>
              : c.replies.length ? <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700">Cevaplandı</span>
              : <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Cevap bekliyor</span>}
          </Link>
        ))}
        {!complaints.length && <p className="p-6 text-sm text-slate-500">Yayında şikayet yok.</p>}
      </div>
    </div>
  );
}
