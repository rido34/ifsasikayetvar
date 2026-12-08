import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Yönetimi" };

export default async function AdminCompanies({ searchParams }: { searchParams: Promise<{ q?: string; durum?: string }> }) {
  await requireAdmin();
  const { q = "", durum = "all" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const where = {
    ...(term ? { OR: [{ name: { contains: term } }, { nameNorm: { contains: term.toLocaleLowerCase("tr-TR") } }, { slug: { contains: term } }, { contactEmail: { contains: term } }] } : {}),
    ...(durum === "claimed" ? { claimed: true } : durum === "unclaimed" ? { claimed: false } : durum === "premium" ? { premiumUntil: { gt: new Date() } } : {}),
  };
  const [companies, total, claimed, premium] = await Promise.all([
    db.company.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, slug: true, claimed: true, contactEmail: true, website: true, premiumUntil: true, planTier: true, createdAt: true, _count: { select: { members: true, complaints: true, claims: true } } } }),
    db.company.count(), db.company.count({ where: { claimed: true } }), db.company.count({ where: { premiumUntil: { gt: new Date() } } }),
  ]);
  return (
    <main className="mx-auto max-w-7xl px-4 py-7">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Üye ve firma</p><h1 className="mt-1 text-3xl font-black">Firma yönetimi</h1><p className="mt-2 text-sm text-slate-500">Firma profilleri, sahiplenme ve paket durumlarını inceleyin.</p></div><Link href="/admin/ozet" className="btn-outline">← Kokpite dön</Link></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">{[[ "Toplam firma", total ],[ "Sahiplenilmiş firma", claimed ],[ "Aktif premium", premium ]].map(([label, value]) => <div className="card p-4" key={label}><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{Number(value).toLocaleString("tr-TR")}</p></div>)}</div>
      <form className="card mt-6 flex flex-wrap items-end gap-3 p-4" action="/admin/firmalar">
        <label className="min-w-[220px] flex-1"><span className="label">Firma ara</span><input className="input" name="q" defaultValue={q} placeholder="Firma adı, e-posta veya adres adı" /></label>
        <label><span className="label">Firma durumu</span><select className="input" name="durum" defaultValue={durum}><option value="all">Tüm firmalar</option><option value="claimed">Sahiplenilmiş</option><option value="unclaimed">Sahiplenilmemiş</option><option value="premium">Aktif premium</option></select></label>
        <button className="btn-primary" type="submit">Filtrele</button><Link className="btn-outline" href="/admin/firmalar">Temizle</Link>
      </form>
      <div className="mt-4 flex items-center justify-between"><h2 className="font-extrabold">Firma kayıtları</h2><span className="text-xs text-slate-500">En yeni kayıtlar · En fazla 50 sonuç</span></div>
      <div className="card mt-3 overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Firma</th><th className="p-4">Sahiplenme</th><th className="p-4">Üyeler</th><th className="p-4">Şikâyetler</th><th className="p-4">Paket</th><th className="p-4">Kayıt tarihi</th></tr></thead><tbody className="divide-y divide-slate-100">{companies.map(c => <tr key={c.id} className="hover:bg-slate-50"><td className="p-4"><Link href={`/firma/${c.slug}`} className="font-bold text-indigo-700 hover:underline">{c.name}</Link><p className="text-xs text-slate-500">{c.contactEmail || c.website || c.slug}</p></td><td className="p-4">{c.claimed ? <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">Sahiplenilmiş</span> : <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">Bekliyor / sahipsiz</span>}</td><td className="p-4 tabular-nums">{c._count.members}</td><td className="p-4 tabular-nums">{c._count.complaints}<p className="text-xs text-slate-400">{c._count.claims} başvuru</p></td><td className="p-4 text-xs">{c.premiumUntil && c.premiumUntil > new Date() ? <><span className="font-bold text-violet-700">{c.planTier || "Premium"}</span><p className="mt-1 text-slate-500">Bitiş: {formatDate(c.premiumUntil)}</p></> : <span className="text-slate-400">Aktif paket yok</span>}</td><td className="p-4 text-xs text-slate-600">{formatDate(c.createdAt)}</td></tr>)}</tbody></table>{companies.length === 0 && <p className="p-8 text-center text-sm text-slate-500">Aramanızla eşleşen firma bulunamadı.</p>}</div>
      <p className="mt-3 text-xs text-slate-400">Bu ekran salt okunurdur. Firma sahiplenme ve paket kararları mevcut başvuru/moderasyon akışlarından verilir.</p>
    </main>
  );
}
