"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Item = { id: string; title: string; url: string; source: string; sourceUrl: string; publishedAt: string | null; summary: string; kind: "resmi-duyuru" | "sektor-haberi" };
type Payload = { updatedAt: string; stale: boolean; items: Item[]; sources: { name: string; url: string }[]; failures: string[] };

function date(value: string | null) {
  if (!value) return "Kaynakta tarih bilgisi yok";
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(value));
}
export default function GundemPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/gundem", { cache: "no-store" });
      if (!r.ok) throw new Error("Kaynaklara şu anda erişilemiyor.");
      setData(await r.json()); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Bir hata oluştu."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); const t = setInterval(() => { if (!document.hidden) void load(); }, 5 * 60 * 1000); return () => clearInterval(t); }, [load]);
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
    <div className="rounded-[2rem] bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-6 text-white sm:p-9">
      <p className="text-xs font-black uppercase tracking-[.25em] text-amber-300">Kaynaklı otomatik akış</p>
      <h1 className="mt-3 text-3xl font-black sm:text-5xl">Tüketici gündemi</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">Resmî kurum ve meslek kuruluşlarının herkese açık haber ve duyuruları kaynak bağlantılarıyla listelenir. Bu içerikler kullanıcı şikâyeti veya platform tarafından doğrulanmış iddia değildir.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-indigo-100">
        <span className="rounded-full bg-white/10 px-3 py-1.5">{data?.items.length ?? 0} içerik</span>
        <span>{data ? "Son kontrol: " + date(data.updatedAt) : "Kaynaklar kontrol ediliyor…"}</span>
        <button onClick={() => { setLoading(true); void load(); }} className="rounded-full border border-white/25 px-3 py-1.5 font-bold hover:bg-white/10">↻ Şimdi yenile</button>
      </div>
    </div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
    {data?.stale && <p className="mt-4 text-xs text-amber-700">Bazı kaynaklara ulaşılamadı; gösterilen kayıtlar son başarılı kontrolden alınmış olabilir.</p>}
    <div className="mt-7 grid gap-4 lg:grid-cols-[1fr_280px]">
      <section className="space-y-3">
        {loading && !data && <div className="rounded-2xl border p-6 text-sm text-slate-500">Güncel içerikler yükleniyor…</div>}
        {data?.items.map(item => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className={item.kind === "resmi-duyuru" ? "rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800" : "rounded-full bg-sky-50 px-2.5 py-1 text-sky-800"}>{item.kind === "resmi-duyuru" ? "Resmî duyuru" : "Sektör haberi"}</span>
            <span className="text-slate-500">{item.source}</span>
            <span className="ml-auto text-slate-400">{date(item.publishedAt)}</span>
          </div>
          <h2 className="mt-3 text-lg font-extrabold leading-snug text-slate-950">{item.title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
          <a href={item.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-bold text-indigo-700 hover:underline">Kaynağın tamamını oku ↗</a>
        </article>)}
        {!loading && data?.items.length === 0 && <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">Kaynaklardan şu anda içerik alınamadı. Daha sonra tekrar kontrol et.</div>}
      </section>
      <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h2 className="font-black">Takip edilen kaynaklar</h2>
        <ul className="mt-3 space-y-3">{data?.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">{s.name} ↗</a></li>)}</ul>
        <p className="mt-4 text-xs leading-5 text-slate-500">Başlıklar ve kısa özetler otomatik alınır. İçeriğin aslı ilgili kurumun sitesindedir; kaynak ve bağlantı korunur.</p>
        <Link href="/canli" className="mt-5 inline-flex text-sm font-bold text-indigo-700 hover:underline">Platformun canlı şikâyet akışı →</Link>
      </aside>
    </div>
  </main>;
}
