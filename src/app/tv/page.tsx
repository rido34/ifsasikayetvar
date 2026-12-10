import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "İFŞA TV | İfşa Şikayetvar", description: "İFŞA TV yayın merkezi. Gündem, tüketici rehberi ve dosya yayınları." };

export default async function TvPage() {
  const videos = await db.tvVideo.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 50 });
  const featured = videos[0];
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-[2rem] bg-[#090d18] text-white shadow-2xl">
        <header className="border-b border-white/10 px-6 py-5 sm:px-10">
          <p className="text-xs font-black tracking-[.28em] text-rose-300">İFŞA ŞİKAYET VAR PRESENTS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-5xl">İFŞA TV</h1>
          <p className="mt-2 text-sm text-slate-400">Gündem • Dosyalar • Tüketici rehberi</p>
        </header>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.5fr_1fr]">
          <section>
            {featured ? <>
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-black">
                <video key={featured.id} className="aspect-video w-full" controls playsInline loop preload="metadata" src={`/api/tv/video/${featured.storageKey}`} />
              </div>
              <h2 className="mt-5 text-2xl font-black">{featured.title}</h2>
              {featured.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{featured.description}</p>}
              <p className="mt-3 text-xs text-slate-500">{new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(featured.publishedAt)}</p>
            </> : <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(225,29,72,.25),transparent_55%),linear-gradient(145deg,#172033,#0d1320)] p-8 text-center">
              <div className="grid h-20 w-20 place-items-center rounded-3xl bg-rose-600 text-2xl font-black">TV</div>
              <p className="mt-6 text-xs font-black tracking-[.25em] text-amber-200">İFŞA TV</p>
              <h2 className="mt-3 text-2xl font-black sm:text-3xl">İlk yayın hazırlanıyor</h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">Yayınlarımız burada yayımlandığı anda izlenebilir olacak. Yeni videolar eklendikçe yayın arşivi otomatik güncellenecek.</p>
              <a href="https://youtube.com/@ifsadolandrcsayfalar" target="_blank" rel="noreferrer" className="mt-6 rounded-full bg-rose-600 px-6 py-3 text-sm font-extrabold hover:bg-rose-500">YouTube kanalını ziyaret et ↗</a>
            </div>}
          </section>
          <aside className="space-y-4">
            <h2 className="text-sm font-black tracking-widest text-slate-400">YAYIN ARŞİVİ · {videos.length}</h2>
            {videos.length ? videos.map((video) => <article key={video.id} className="space-y-2 rounded-2xl border border-white/10 bg-white/[.04] p-3">
              <video className="aspect-video w-full rounded-xl bg-black" controls playsInline loop preload="none" src={`/api/tv/video/${video.storageKey}`} />
              <span className="text-xs font-black text-rose-300">{new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(video.publishedAt)}</span>
              <h3 className="font-extrabold">{video.title}</h3>
              {video.description && <p className="line-clamp-2 text-xs text-slate-400">{video.description}</p>}
            </article>) : <p className="rounded-2xl border border-white/10 p-4 text-sm text-slate-400">Henüz yayımlanmış video bulunmuyor.</p>}
            <p className="rounded-2xl bg-amber-300/10 p-4 text-xs leading-5 text-amber-100">İFŞA TV yayınları yönetim panelinden doğrudan yayımlanır. Yayımlanan içerikler bu ekranda otomatik listelenir.</p>
          </aside>
        </div>
      </div>
      <div className="mt-6"><Link href="/" className="text-sm font-bold text-indigo-700 hover:underline">← Ana sayfaya dön</Link></div>
    </main>
  );
}
