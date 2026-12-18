"use client";

import { useMemo, useState } from "react";

type VideoItem = { id: string; title: string; description: string; publishedAt: string; url: string };

export default function TvLibrary({ videos, hasYoutubeVideos = false }: { videos: VideoItem[]; hasYoutubeVideos?: boolean }) {
  const [query,setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("tr-TR");
    if (!normalized) return videos;
    return videos.filter(video => `${video.title} ${video.description}`.toLocaleLowerCase("tr-TR").includes(normalized));
  },[videos,query]);
  return <section aria-labelledby="tv-archive-title">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-[10px] font-black tracking-[.25em] text-red-300">İÇERİK KÜTÜPHANESİ</p><h2 id="tv-archive-title" className="mt-1 text-2xl font-black">Yayın arşivi</h2><p className="mt-1 text-xs text-slate-500">Yayımlanan videoları ara ve yeniden izle.</p></div>
      <label className="w-full sm:max-w-xs"><span className="sr-only">Yayınlarda ara</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Yayınlarda ara…" className="w-full rounded-xl border border-white/10 bg-white/[.05] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/15" /></label>
    </div>
    {filtered.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map(video=><article key={video.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.035] transition hover:-translate-y-0.5 hover:border-red-500/40 hover:bg-white/[.06]"><video className="aspect-video w-full bg-black" controls playsInline preload="none" src={video.url} /><div className="p-4"><p className="text-[10px] font-black tracking-wider text-red-300">{new Intl.DateTimeFormat("tr-TR",{dateStyle:"medium"}).format(new Date(video.publishedAt))}</p><h3 className="mt-2 line-clamp-2 font-extrabold">{video.title}</h3>{video.description && <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-400">{video.description}</p>}</div></article>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center"><p className="font-bold text-slate-300">{videos.length ? "Aramana uygun yayın bulunamadı." : hasYoutubeVideos ? "YouTube videoları yukarıdaki bölümde listeleniyor." : "Arşivde henüz yayın yok."}</p><p className="mt-2 text-xs text-slate-500">{videos.length ? "Başka bir kelime deneyebilirsin." : hasYoutubeVideos ? "Siteye yüklenen özel yayınlar yayımlandığında burada görünecek." : "Yeni videolar yayımlandığında burada listelenecek."}</p></div>}
  </section>;
}
