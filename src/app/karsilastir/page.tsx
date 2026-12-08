import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Firma Karşılaştırma Merkezi | İFŞA ŞİKAYET VAR",
  description: "Firmaların yayınlanmış şikayet sayılarını, cevaplama ve kullanıcıların bildirdiği çözüm oranlarını karşılaştırın.",
};

type CompanyStats = {
  id: string;
  name: string;
  slug: string;
  total: number;
  answered: number;
  resolved: number;
  averageRating: number | null;
  ratingCount: number;
};

async function stats(slug: string): Promise<CompanyStats | null> {
  const company = await db.company.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });
  if (!company) return null;
  const [total, answered, resolved, ratings] = await Promise.all([
    db.complaint.count({ where: { companyId: company.id, status: "APPROVED" } }),
    db.complaint.count({ where: { companyId: company.id, status: "APPROVED", replies: { some: { isCompany: true } } } }),
    db.complaint.count({ where: { companyId: company.id, status: "APPROVED", resolved: true } }),
    db.complaint.aggregate({ where: { companyId: company.id, status: "APPROVED", rating: { not: null } }, _avg: { rating: true }, _count: { rating: true } }),
  ]);
  return { ...company, total, answered, resolved, averageRating: ratings._avg.rating, ratingCount: ratings._count.rating };
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-slate-950">{value}</p><p className="mt-1 text-[11px] leading-4 text-slate-500">{hint}</p></div>;
}

function CompanyColumn({ company }: { company: CompanyStats }) {
  const responseRate = company.total ? Math.round(company.answered / company.total * 100) : 0;
  const resolutionRate = company.total ? Math.round(company.resolved / company.total * 100) : 0;
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Firma profili</p><h2 className="mt-1 text-xl font-black">{company.name}</h2></div>
        <Link href={`/firma/${company.slug}`} className="shrink-0 text-xs font-bold text-indigo-700 hover:underline">Profili aç ↗</Link>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Metric label="Yayınlanmış şikayet" value={String(company.total)} hint="Onaylı kayıtlar" />
        <Metric label="Firma cevaplama oranı" value={`%${responseRate}`} hint={`${company.answered} şikayete firma yanıtı var`} />
        <Metric label="Kullanıcı bildirimli çözüm" value={String(company.resolved)} hint={`%${resolutionRate} çözüm oranı`} />
        <Metric label="Yanıt sonrası puan" value={company.averageRating == null ? "—" : `★ ${company.averageRating.toFixed(1)}/5`} hint={`${company.ratingCount} kullanıcı değerlendirmesi`} />
      </div>
      <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Bu göstergeler platformdaki yayınlanmış kullanıcı bildirimlerinden hesaplanır; resmî denetim veya bağımsız kalite belgesi değildir. Çözüm durumu kullanıcı tarafından bildirilir.</p>
    </article>
  );
}

export default async function CompareCompanies({ searchParams }: { searchParams: Promise<{ firma1?: string; firma2?: string }> }) {
  const params = await searchParams;
  const [companies, first, second] = await Promise.all([
    db.company.findMany({ where: { slug: { not: "misafir-firma-onay-bekliyor" } }, orderBy: { name: "asc" }, take: 300, select: { name: true, slug: true } }),
    params.firma1 ? stats(params.firma1) : Promise.resolve(null),
    params.firma2 && params.firma2 !== params.firma1 ? stats(params.firma2) : Promise.resolve(null),
  ]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div className="rounded-[2rem] bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-6 text-white sm:p-9">
        <p className="text-xs font-black uppercase tracking-[.25em] text-amber-300">Tüketici karar merkezi</p>
        <h1 className="mt-3 text-3xl font-black sm:text-5xl">Firmaları karşılaştır</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">Şikayet sayılarını, firmaların cevap verme durumunu ve kullanıcıların bildirdiği çözümleri aynı ekranda incele. Veriler yalnızca platformdaki yayınlanmış kayıtlardan hesaplanır.</p>
      </div>
      <form className="mt-6 grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
        <label className="block text-sm font-bold">Birinci firma
          <select name="firma1" defaultValue={params.firma1 ?? ""} className="input mt-2">
            <option value="">Firma seçin</option>
            {companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-bold">İkinci firma
          <select name="firma2" defaultValue={params.firma2 ?? ""} className="input mt-2">
            <option value="">Firma seçin</option>
            {companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <button className="btn-primary min-h-11">Karşılaştır</button>
      </form>
      {first && second ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2"><CompanyColumn company={first} /><CompanyColumn company={second} /></div>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <div className="text-4xl">⚖️</div><h2 className="mt-3 text-xl font-black">İki firmayı seç, verileri yan yana gör</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">Şu anda {companies.length} firma karşılaştırma listesinde. Bir firma seçerek profilini inceleyebilir, iki firma seçerek doğrudan karşılaştırabilirsin.</p>
          <Link href="/firmalar" className="mt-4 inline-flex font-bold text-indigo-700 hover:underline">Tüm firma rehberi →</Link>
        </div>
      )}
      {params.firma1 && !first && <p className="mt-4 text-sm text-rose-700">Birinci firma bulunamadı. Lütfen listeden yeniden seç.</p>}
      {params.firma2 && params.firma2 === params.firma1 && <p className="mt-4 text-sm text-rose-700">Karşılaştırmak için iki farklı firma seçmelisin.</p>}
      {params.firma2 && params.firma2 !== params.firma1 && !second && <p className="mt-4 text-sm text-rose-700">İkinci firma bulunamadı. Lütfen listeden yeniden seç.</p>}
    </main>
  );
}
