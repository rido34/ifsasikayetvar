import Link from "next/link";
import type { ConsumerRadarData, ConsumerRadarRow } from "@/lib/rawdb";
import { radarTrend } from "@/lib/consumer-radar";

function periodLabel(from: string, to: string) {
  const fmt = (v: string) => new Date(v).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" });
  return `${fmt(from)} – ${fmt(to)}`;
}
function Trend({ current, previous }: { current: number; previous: number }) {
  const t = radarTrend(current, previous);
  const label = t.direction === "up" ? `↑ %${t.changePercent} artış` : t.direction === "down" ? `↓ %${Math.abs(t.changePercent ?? 0)} azalış` : t.direction === "new" ? "Yeni hareket" : "Değişmedi";
  const style = t.direction === "up" ? "bg-rose-50 text-rose-700" : t.direction === "down" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600";
  return <span className={`rounded-full px-2 py-1 text-[10px] font-extrabold ${style}`}>{label}</span>;
}
function DataList({ title, icon, rows, hrefPrefix, empty, limit }: { title: string; icon: string; rows: ConsumerRadarRow[]; hrefPrefix: string; empty: string; limit: number }) {
  const visible = rows.slice(0, limit);
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
    <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900"><span aria-hidden>{icon}</span>{title}</h3>
    {visible.length ? <ol className="mt-3 space-y-2">{visible.map((row, i) => <li key={row.slug}>
      <Link href={`${hrefPrefix}${row.slug}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-slate-50">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-black text-indigo-700">{i + 1}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-slate-800">{row.name}</span><span className="mt-1 flex flex-wrap items-center gap-2"><span className="text-[11px] text-slate-500">{row.current} şikâyet · önceki dönem {row.previous}</span><Trend current={row.current} previous={row.previous} /></span></span>
        <span className="text-slate-300" aria-hidden>›</span>
      </Link>
    </li>)}</ol> : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">{empty}</p>}
  </section>;
}
export default function ConsumerRadar({ data, compact = false }: { data: ConsumerRadarData; compact?: boolean }) {
  const diff = data.currentTotal - data.previousTotal, trend = radarTrend(data.currentTotal, data.previousTotal);
  const trendText = trend.direction === "up" ? `Önceki 7 güne göre %${trend.changePercent} artış` : trend.direction === "down" ? `Önceki 7 güne göre %${Math.abs(trend.changePercent ?? 0)} azalış` : trend.direction === "new" ? "Önceki dönemde yayınlanmış kayıt yok" : "Önceki 7 günle aynı";
  const limit = compact ? 4 : 8;
  return <section className={compact ? "mx-auto mt-8 max-w-6xl px-4" : "mt-6"} aria-labelledby="consumer-radar-title" data-testid="consumer-radar">
    <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-[#f8f7ff] via-white to-[#effbfa] p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div>
        <p className="text-[11px] font-black uppercase tracking-[.2em] text-indigo-700">📡 İFŞA veriye bakıyor</p>
        <h2 id="consumer-radar-title" className="mt-1 text-xl font-black text-slate-950 sm:text-2xl">Tüketici Radarı</h2>
        <p className="mt-1 text-xs leading-5 text-slate-600">Son 7 günde öne çıkan şikâyet konuları ve firmalar</p>
      </div>{compact && <Link href="/tuketici-radari" className="rounded-full bg-indigo-950 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-800">Radarın tamamı →</Link>}</div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#17132e] p-4 text-white"><p className="text-[11px] font-semibold text-indigo-200">Son 7 gün</p><p className="mt-1 text-3xl font-black tabular-nums">{data.currentTotal.toLocaleString("tr-TR")}</p><p className="text-[11px] text-indigo-100">yayınlanmış şikâyet</p></div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200"><p className="text-[11px] font-semibold text-slate-500">Önceki 7 gün</p><p className="mt-1 text-3xl font-black tabular-nums text-slate-900">{data.previousTotal.toLocaleString("tr-TR")}</p><p className="text-[11px] text-slate-500">yayınlanmış şikâyet</p></div>
        <div className="col-span-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:col-span-1"><p className="text-[11px] font-semibold text-slate-500">Değişim</p><p className={`mt-1 text-lg font-black ${diff > 0 ? "text-rose-700" : diff < 0 ? "text-emerald-700" : "text-slate-900"}`}>{diff > 0 ? "+" : ""}{diff.toLocaleString("tr-TR")}</p><p className="text-[11px] text-slate-500">{trendText}</p></div>
      </div>
      <div className="mt-3 text-[11px] text-slate-500">Karşılaştırma dönemi: {periodLabel(data.from, data.to)} · Yalnızca onaylı, temsili olmayan şikâyetler.</div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <DataList title="Öne çıkan şikâyet konuları" icon="🔥" rows={data.categories} hrefPrefix="/kategori/" limit={limit} empty="Bu dönemde listelenecek yeterli yayınlanmış gerçek şikâyet bulunmuyor." />
        <DataList title="Son 7 günde öne çıkan firmalar" icon="🏢" rows={data.firms} hrefPrefix="/firma/" limit={limit} empty="Bu dönemde firmalar için gösterilecek yeterli yayınlanmış gerçek şikâyet bulunmuyor." />
      </div>
      {!compact && <p className="mt-4 rounded-xl bg-white/80 p-3 text-xs leading-5 text-slate-600">Bu gösterge yalnızca İFŞA Şikayetvar’da yayınlanmış kullanıcı bildirimlerini sayar. Şikâyet sayısı tek başına bir firma hakkında kusur, ihlal veya resmî karar kanıtı değildir. Veriler, önceki 7 günlük dönemle karşılaştırılır.</p>}
    </div>
  </section>;
}
