import { requireAdmin } from "@/lib/session";
import { getAdAnalytics } from "@/lib/ad-analytics";
import Link from "next/link";

export const dynamic="force-dynamic";
export const metadata={title:"Reklam İstatistikleri"};

export default async function AdStatsPage({searchParams}:{searchParams:Promise<{days?:string}>}) {
  await requireAdmin();
  const params=await searchParams;
  const parsed=Number(params.days || 30);
  const stats=await getAdAnalytics([7,30,90].includes(parsed)?parsed:30);
  const ctr=stats.impressions ? (stats.clicks/stats.impressions*100).toFixed(2) : "0.00";
  return <main className="mx-auto max-w-6xl px-4 py-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam performansı</h1><p className="mt-2 text-sm text-slate-500">Görünür alana gelen reklam gösterimleri ve tıklamalar.</p></div><Link href="/admin/reklam" className="btn-outline">← Reklam yönetimi</Link></div>
    <div className="mt-5 flex gap-2">{[7,30,90].map(n=><Link key={n} href={"?days="+n} className={"rounded-xl border px-4 py-2 text-sm font-bold "+(stats.days===n?"border-indigo-700 bg-indigo-700 text-white":"border-slate-200 bg-white text-slate-700")}>{n} gün</Link>)}</div>
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      <article className="card p-5"><p className="text-sm font-semibold text-slate-500">Gösterim</p><p className="mt-2 text-3xl font-black tabular-nums">{stats.impressions.toLocaleString("tr-TR")}</p></article>
      <article className="card p-5"><p className="text-sm font-semibold text-slate-500">Tıklama</p><p className="mt-2 text-3xl font-black tabular-nums">{stats.clicks.toLocaleString("tr-TR")}</p></article>
      <article className="card p-5"><p className="text-sm font-semibold text-slate-500">Tıklama oranı</p><p className="mt-2 text-3xl font-black tabular-nums"> %{ctr}</p></article>
    </div>
    <section className="card mt-5 overflow-hidden"><div className="border-b border-slate-100 p-4"><h2 className="font-extrabold">Reklam alanlarına göre performans</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Reklam alanı</th><th className="p-3 text-right">Gösterim</th><th className="p-3 text-right">Tıklama</th><th className="p-3 text-right">TO</th></tr></thead><tbody>{stats.bySlot.map(row=><tr key={row.slot} className="border-t border-slate-100"><td className="p-3 font-semibold">{row.slot}</td><td className="p-3 text-right tabular-nums">{row.impressions.toLocaleString("tr-TR")}</td><td className="p-3 text-right tabular-nums">{row.clicks.toLocaleString("tr-TR")}</td><td className="p-3 text-right tabular-nums">%{row.impressions?(row.clicks/row.impressions*100).toFixed(2):"0.00"}</td></tr>)}{!stats.bySlot.length&&<tr><td colSpan={4} className="p-8 text-center text-slate-500">Henüz reklam etkinliği yok.</td></tr>}</tbody></table></div></section>
    <section className="card mt-5 overflow-hidden"><div className="border-b border-slate-100 p-4"><h2 className="font-extrabold">Günlük performans</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Tarih</th><th className="p-3 text-right">Gösterim</th><th className="p-3 text-right">Tıklama</th></tr></thead><tbody>{stats.daily.map(row=><tr key={row.day} className="border-t border-slate-100"><td className="p-3">{row.day}</td><td className="p-3 text-right tabular-nums">{row.impressions}</td><td className="p-3 text-right tabular-nums">{row.clicks}</td></tr>)}</tbody></table></div></section>
  </main>;
}
