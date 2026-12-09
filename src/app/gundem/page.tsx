"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Item = { id: string; title: string; url: string; source: string; sourceUrl: string; publishedAt: string | null; summary: string; imageUrl: string | null; kind: "resmi-duyuru" | "sektor-haberi" | "kaynakli-vaka" };
type Payload = { updatedAt: string; stale: boolean; items: Item[]; sources: { name: string; url: string }[]; failures: string[] };

const GUIDES = [
  { title: "Tüketici Bilgi Rehberi", source: "Ticaret Bakanlığı", detail: "Ayıplı ürün, garanti, fiyat etiketi, mesafeli satış ve tüketici hakem heyeti başvuruları.", url: "https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/tuketici-bilgi-rehberi", icon: "⚖️" },
  { title: "BTK Tüketici İşlemleri", source: "Bilgi Teknolojileri ve İletişim Kurumu", detail: "Elektronik haberleşme, abonelik, numara taşıma ve tüketici şikâyeti kanalları.", url: "https://tuketici.btk.gov.tr/", icon: "📱" },
  { title: "Kişisel Verilerin Korunması", source: "Kişisel Verileri Koruma Kurumu", detail: "Kişisel veriler, dijital mahremiyet ve ilgili kişi haklarına dair resmî bilgilendirmeler.", url: "https://www.kvkk.gov.tr/", icon: "🔐" },
];

function date(value: string | null) {
  if (!value) return "Kaynakta tarih bilgisi yok";
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" }).format(new Date(value));
}
function ArticleImage({ item }: { item: Item }) {
  if (item.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.imageUrl} alt={item.title} loading="lazy" referrerPolicy="no-referrer" className="h-48 w-full rounded-xl bg-slate-100 object-cover sm:h-56" />;
  }
  return <div className="flex h-40 w-full items-center justify-center rounded-xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-teal-800 text-white sm:h-48"><div className="text-center"><div className="text-3xl">{item.kind === "resmi-duyuru" ? "🏛️" : "📊"}</div><p className="mt-2 text-xs font-black tracking-[.22em]">İFŞA GÜNDEM</p></div></div>;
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
      <p className="text-xs font-black uppercase tracking-[.25em] text-amber-300">Resmî kaynaklardan otomatik güncellenir</p>
      <h1 className="mt-3 text-3xl font-black sm:text-5xl">Tüketici gündemi</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">Resmî duyuruların yanında, kamuya açık haber ve karar metinlerinden derlenen tüketici vakaları. Kaynaklı vakalar kullanıcı tarafından gönderilmiş şikâyet değildir; her kaydın asıl bağlantısı korunur.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-indigo-100">
        <span className="rounded-full bg-white/10 px-3 py-1.5">{data?.items.length ?? 0} içerik</span>
        <span>{data ? "Son kontrol: " + date(data.updatedAt) : "Resmî kaynaklar kontrol ediliyor…"}</span>
        <button onClick={() => { setLoading(true); void load(); }} className="rounded-full border border-white/25 px-3 py-1.5 font-bold hover:bg-white/10">↻ Şimdi yenile</button>
      </div>
    </div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
    {data?.stale && <p className="mt-4 text-xs text-amber-700">Bazı kaynaklara ulaşılamadı; gösterilen kayıtlar son başarılı kontrolden alınmış olabilir.</p>}
    <div className="mt-7 grid gap-4 lg:grid-cols-[1fr_280px]">
      <section className="grid gap-4 sm:grid-cols-2">
        {loading && !data && <div className="rounded-2xl border p-6 text-sm text-slate-500">Güncel içerikler yükleniyor…</div>}
        {data?.items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <ArticleImage item={item} />
          <div className="flex flex-wrap items-center gap-2 px-1 pt-3 text-[11px] font-bold">
            <span className={item.kind === "resmi-duyuru" ? "rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800" : "rounded-full bg-sky-50 px-2.5 py-1 text-sky-800"}>{item.kind === "resmi-duyuru" ? "Resmî duyuru" : item.kind === "kaynakli-vaka" ? "Kaynaklı tüketici vakası" : "Sektör haberi"}</span>
            <span className="text-slate-500">{item.source}</span>
          </div>
          <h2 className="mt-2 px-1 text-base font-extrabold leading-snug text-slate-950">{item.title}</h2>
          <p className="mt-2 px-1 text-sm leading-6 text-slate-600">{item.summary}</p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 px-1 pt-3">
            <span className="text-[11px] text-slate-400">{date(item.publishedAt)}</span>
            <a href={item.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-indigo-700 hover:underline">Kaynağı oku ↗</a>
          </div>
          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-600">
            <span className="font-extrabold text-slate-800">İFŞA ŞİKAYET VAR</span> · Tüketici hakları ve güncel bilgilendirmeler için{" "}
            <a href="https://www.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR ana sayfa" className="font-bold text-indigo-700 hover:underline">ifsasikayetvar.com</a>
            {" "}· <a href="https://blog.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR blog" className="font-bold text-indigo-700 hover:underline">Blog</a>
            {" "}· <a href="https://www.instagram.com/ifsasikayetvar/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Instagram" className="font-bold text-indigo-700 hover:underline">Instagram</a>
            {" "}· <a href="https://www.tiktok.com/@ifsasikayetvar" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR TikTok" className="font-bold text-indigo-700 hover:underline">TikTok</a>
            {" "}· <a href="https://www.facebook.com/share/1E4JpLkquv/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Facebook sayfası" className="font-bold text-indigo-700 hover:underline">Facebook</a>
            {" "}· <a href="https://www.facebook.com/share/g/1MDJQCnGDe/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Facebook grubu" className="font-bold text-indigo-700 hover:underline">Grup</a>
            {" "}· <a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR YouTube" className="font-bold text-indigo-700 hover:underline">YouTube</a>
          </div>
        </article>)}
        {!loading && data?.items.length === 0 && <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">Kaynaklardan şu anda içerik alınamadı. Daha sonra tekrar kontrol et.</div>}
      </section>
      <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h2 className="font-black">Takip edilen resmî kaynaklar</h2>
        <ul className="mt-3 space-y-3">{data?.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">{s.name} ↗</a></li>)}</ul>
        <p className="mt-4 text-xs leading-5 text-slate-500">Başlık, kısa açıklama ve uygun kapak görseli kaynağın herkese açık sayfasından alınır. Görselin kaynağı ilgili kurumdur; tam metin için kaynak bağlantısını açın.</p>
        <Link href="/canli" className="mt-5 inline-flex text-sm font-bold text-indigo-700 hover:underline">Platformun canlı şikâyet akışı →</Link>
      </aside>
    </div>
      <section className="mt-10">
      <div className="mb-4"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-indigo-600">Doğrudan kurum kaynakları</p><h2 className="mt-1 text-2xl font-black text-slate-950">Resmî tüketici rehberleri</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Hakların ve başvuru yolların hakkında kurumların yayımladığı güncel rehberlere doğrudan ulaş.</p></div>
      <div className="grid gap-3 md:grid-cols-3">
        {GUIDES.map((guide) => <a key={guide.url} href={guide.url} target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-2xl">{guide.icon}</span><span className="text-[11px] font-bold text-indigo-700">{guide.source}</span></div>
          <h3 className="mt-3 font-extrabold text-slate-950">{guide.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{guide.detail}</p><span className="mt-4 inline-flex text-sm font-bold text-indigo-700">Resmî rehberi aç ↗</span>
        </a>)}
      </div>
    </section>
  </main>;
}
