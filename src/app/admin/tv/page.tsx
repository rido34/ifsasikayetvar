import { requireAdmin } from "@/lib/session";
import TvPublisher from "@/components/admin/TvPublisher";
import TvVideoActions from "@/components/admin/TvVideoActions";
import Link from "next/link";
import { db } from "@/lib/db";
import { getFilmCatalog } from "@/lib/film-catalog";
import FilmCatalogManager from "@/components/admin/FilmCatalogManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "İFŞA TV Yönetim Merkezi" };

export default async function AdminTvPage() {
  await requireAdmin();
  const [videos,total,films] = await Promise.all([
    db.tvVideo.findMany({ orderBy: { publishedAt: "desc" }, take: 50 }),
    db.tvVideo.count(),
    getFilmCatalog(),
  ]);
  return <main className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
    <header className="overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_90%_0%,rgba(220,38,38,.25),transparent_45%),linear-gradient(120deg,#111827,#080b12)] p-6 text-white shadow-xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-[10px] font-black tracking-[.3em] text-red-300">İFŞA · YAYIN OPERASYONLARI</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">İFŞA TV Yönetim Merkezi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Yayın arşivini takip et, yeni video ekle ve halka açık TV ekranını kontrol et.</p></div><Link href="/tv" target="_blank" className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-extrabold text-white hover:bg-white/15">TV sayfasını aç ↗</Link></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] font-bold tracking-widest text-slate-400">TOPLAM VİDEO</p><p className="mt-1 text-3xl font-black">{total}</p></div><div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] font-bold tracking-widest text-slate-400">YAYINDA</p><p className="mt-1 text-3xl font-black">{videos.filter(video=>video.status==="PUBLISHED").length}</p></div><div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] font-bold tracking-widest text-slate-400">SON EKLENEN</p><p className="mt-2 text-sm font-bold">{videos[0] ? new Intl.DateTimeFormat("tr-TR",{dateStyle:"medium"}).format(videos[0].createdAt) : "Henüz içerik yok"}</p></div></div>
    </header>
    <FilmCatalogManager initialFilms={films} />
    <section className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
      <div><div className="mb-3"><p className="text-[10px] font-black tracking-[.2em] text-red-600">İÇERİK EKLE</p><h2 className="mt-1 text-xl font-black">Yeni video yayımla</h2><p className="mt-1 text-xs text-slate-500">Video başlığı ve açıklamasını girerek yayın arşivine ekle.</p></div><TvPublisher /></div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-black">Yayın arşivi</h2><p className="mt-1 text-xs text-slate-500">Son 50 kayıt · En yeni önce</p></div><Link href="/tv" target="_blank" className="text-xs font-bold text-red-700 hover:underline">Halka açık görünüm ↗</Link></div>
        {videos.length ? <div className="divide-y divide-slate-100">{videos.map(video=><article key={video.id} className="flex flex-wrap items-center gap-3 px-5 py-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700">▶</span><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold">{video.title}</h3><p className="mt-1 text-[11px] text-slate-500">{new Intl.DateTimeFormat("tr-TR",{dateStyle:"medium",timeStyle:"short"}).format(video.publishedAt)} · {video.contentType}</p></div><span className={`rounded-full px-3 py-1 text-[10px] font-black ${video.status==="PUBLISHED"?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-600"}`}>{video.status==="PUBLISHED"?"YAYINDA":video.status==="HIDDEN"?"YAYINDAN KALDIRILDI":video.status}</span><a href={`/api/tv/video/${video.storageKey}`} target="_blank" rel="noreferrer" className="text-xs font-bold text-indigo-700 hover:underline">Dosyayı aç ↗</a><TvVideoActions id={video.id} status={video.status} /></article>)}</div> : <div className="p-8 text-center"><p className="text-sm font-bold text-slate-700">Henüz video eklenmemiş.</p><p className="mt-1 text-xs text-slate-500">İlk yayını sol taraftaki formdan yükleyebilirsin.</p></div>}
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs text-amber-900"><p><b>Yönetim notu:</b> Videoları buradan yayından kaldırabilir, yeniden yayımlayabilir veya dosyasıyla birlikte kalıcı silebilirsin.</p><Link href="/admin/ozet" className="shrink-0 font-bold hover:underline">Ana yönetim paneli ←</Link></div>
  </main>;
}
