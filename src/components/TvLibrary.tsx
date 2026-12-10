"use client";

import { useMemo, useState } from "react";

type Category = "FILM" | "BELGESEL" | "PROGRAM" | "KISA_VIDEO" | "HABER";
type VideoItem = { id: string; title: string; description: string; category: Category; publishedAt: string; url: string };
const CATEGORIES: { id: Category | "ALL"; label: string }[] = [
  { id: "ALL", label: "Tümü" }, { id: "FILM", label: "Filmler" }, { id: "BELGESEL", label: "Belgeseller" },
  { id: "PROGRAM", label: "Programlar" }, { id: "KISA_VIDEO", label: "Kısa Videolar" }, { id: "HABER", label: "Haber Dosyaları" },
];
const LABELS: Record<Category, string> = { FILM: "FİLM", BELGESEL: "BELGESEL", PROGRAM: "PROGRAM", KISA_VIDEO: "KISA VİDEO", HABER: "HABER DOSYASI" };

export default function TvLibrary({ videos }: { videos: VideoItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("tr-TR");
    return videos.filter(video => (category === "ALL" || video.category === category) &&
      (!normalized || `${video.title} ${video.description}`.toLocaleLowerCase("tr-TR").includes(normalized)));
  }, [videos, query, category]);
  const sections = category === "ALL" ? CATEGORIES.filter(item => item.id !== "ALL") : CATEGORIES.filter(item => item.id === category);
  return <section aria-labelledby="tv-archive-title" className="space-y-9">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-[10px] font-black tracking-[.25em] text-red-300">İFŞA TV KOLEKSİYONU</p><h2 id="tv-archive-title" className="mt-1 text-2xl font-black sm:text-3xl">Keşfet ve izlemeye başla</h2><p className="mt-1 text-xs text-slate-500">Film platformu düzeninde tüm yayınlar bir arada.</p></div>
      <label className="w-full sm:max-w-xs"><span className="sr-only">Yayınlarda ara</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Film veya yayın ara…" className="w-full rounded-xl border border-white/10 bg-white/[.05] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/15" /></label>
    </div>
    <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="İçerik türü">
      {CATEGORIES.map(item=><button key={item.id} type="button" onClick={()=>setCategory(item.id)} aria-pressed={category===item.id} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-extrabold transition ${category===item.id ? "border-red-500 bg-red-600 text-white" : "border-white/10 bg-white/[.04] text-slate-300 hover:border-red-500/40 hover:text-white"}`}>{item.label}</button>)}
    </div>
    {sections.map(section => {
      const items = filtered.filter(video => section.id !== "ALL" && video.category === section.id);
      if (!items.length) return null;
      return <div key={section.id}>
        <div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] font-black tracking-[.25em] text-red-300">{section.label}</p><h3 className="mt-1 text-xl font-black">{section.id === "FILM" ? "Filmler" : section.id === "BELGESEL" ? "Belgeseller" : section.id === "PROGRAM" ? "Programlar" : section.id === "KISA_VIDEO" ? "Kısa Videolar" : "Haber Dosyaları"}</h3></div><span className="text-xs text-slate-500">{items.length} içerik</span></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map(video=><article key={video.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#11141d] transition hover:-translate-y-1 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20">
          <div className="relative"><video aria-label={video.title} className="aspect-video w-full bg-black object-contain" controls playsInline preload="none" src={video.url} /><span className="absolute left-3 top-3 rounded-md border border-white/10 bg-black/75 px-2 py-1 text-[9px] font-black tracking-wider text-red-200">{LABELS[video.category]}</span></div>
          <div className="p-4"><p className="text-[10px] font-bold text-slate-500">{new Intl.DateTimeFormat("tr-TR",{dateStyle:"medium"}).format(new Date(video.publishedAt))}</p><h4 className="mt-2 line-clamp-2 font-extrabold text-white">{video.title}</h4>{video.description && <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-400">{video.description}</p>}</div>
        </article>)}</div>
      </div>;
    })}
    {!filtered.length && <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center"><p className="font-bold text-slate-300">{videos.length ? "Bu kategoride aramana uygun içerik bulunamadı." : "Koleksiyonda henüz yayın yok."}</p><p className="mt-2 text-xs text-slate-500">{videos.length ? "Başka bir kelime veya kategori deneyebilirsin." : "Yeni filmler ve yayınlar eklendikçe burada görünecek."}</p></div>}
  </section>;
}
