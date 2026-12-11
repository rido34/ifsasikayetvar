import Link from "next/link";
import { db } from "@/lib/db";
import TvLibrary from "@/components/TvLibrary";
import YouTubeChannelVideos from "@/components/YouTubeChannelVideos";
import { getYouTubeChannelVideos } from "@/lib/youtube";
import HomeFilmCarousel from "@/components/HomeFilmCarousel";
import { getFilmCatalog } from "@/lib/film-catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "İFŞA TV | İfşa Şikayetvar", description: "İFŞA TV yayın merkezi. Gündem, tüketici rehberi ve dosya yayınları." };

export default async function TvPage() {
  const [videos, youtubeVideos, filmCatalog] = await Promise.all([
    db.tvVideo.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 50 }),
    getYouTubeChannelVideos(),
    getFilmCatalog(),
  ]);
  const latestYouTube = youtubeVideos[0];
  const latestLocal = videos[0];
  const youtubeIsLatest = !!latestYouTube && (!latestLocal || (Date.parse(latestYouTube.publishedAt) || 0) >= latestLocal.publishedAt.getTime());
  const featured = youtubeIsLatest ? null : latestLocal;
  return (
    <main className="min-h-screen bg-[#07090f] text-white">
      <section className="relative overflow-hidden border-b border-red-950/70 bg-[radial-gradient(ellipse_at_50%_0%,rgba(185,28,28,.32),transparent_55%),linear-gradient(180deg,#160b10,#07090f_75%)]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-9 sm:px-6 sm:pb-12 sm:pt-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/" className="text-xs font-bold text-slate-400 transition hover:text-white">← İFŞA ŞİKAYET VAR</Link>
            <div className="flex flex-wrap gap-2"><Link href="/tv/film-izle" className="relative rounded-full border border-yellow-200 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 px-5 py-2.5 text-xs font-black text-[#241704] shadow-[0_0_10px_rgba(250,204,21,.85),0_0_24px_rgba(245,158,11,.65),0_0_42px_rgba(245,158,11,.35)] ring-1 ring-yellow-100/70 transition duration-300 animate-pulse hover:scale-105 hover:brightness-110 hover:shadow-[0_0_16px_rgba(250,204,21,1),0_0_34px_rgba(245,158,11,.9)]">🍿 Film İzle</Link><a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noreferrer" className="rounded-full border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-black text-red-200 hover:bg-red-500/20">YouTube kanalımız ↗</a></div>
          </div>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ifsa-tv-logo.svg" alt="İFŞA ŞİKAYETVAR TV" className="h-24 w-24 rounded-2xl object-cover shadow-xl shadow-red-950/30 sm:h-32 sm:w-32" />
              <div>
                <p className="text-[10px] font-black tracking-[.35em] text-red-300">İFŞA ŞİKAYET VAR SUNAR</p>
                <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-6xl">İFŞA <span className="text-red-500">TV</span></h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Gündem, tüketici dosyaları ve bilgilendirici yayınlar. İzle, takip et, gelişmelerden haberdar ol.</p>
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
              <p className="text-[9px] font-black tracking-[.2em] text-slate-500">TOPLAM YAYIN</p>
              <p className="mt-1 text-2xl font-black tabular-nums">{(videos.length + youtubeVideos.length).toString().padStart(2,"0")} <span className="text-xs font-bold text-slate-500">VİDEO</span></p>
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
        <section aria-labelledby="featured-broadcast">
          <div className="mb-4 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-red-500" /><p className="text-[10px] font-black tracking-[.25em] text-red-300">ÖNE ÇIKAN YAYIN</p></div>
          {featured ? <div className="grid gap-6 lg:grid-cols-[1.6fr_.8fr] lg:items-center">
            <div className="overflow-hidden rounded-3xl border border-red-500/25 bg-black p-1 shadow-[0_20px_70px_rgba(127,29,29,.2)]"><video key={featured.id} className="aspect-video w-full rounded-[1.25rem] bg-black" controls playsInline preload="metadata" src={`/api/tv/video/${featured.storageKey}`} /></div>
            <div><span className="rounded-full bg-red-500/10 px-3 py-1 text-[10px] font-black text-red-300">SON YAYIN</span><h2 id="featured-broadcast" className="mt-4 text-2xl font-black sm:text-3xl">{featured.title}</h2>{featured.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-400">{featured.description}</p>}<p className="mt-4 text-xs text-slate-500">{new Intl.DateTimeFormat("tr-TR",{dateStyle:"long"}).format(featured.publishedAt)}</p></div>
          </div> : youtubeVideos[0] ? <div className="grid gap-6 lg:grid-cols-[1.6fr_.8fr] lg:items-center">
            <div className="aspect-video overflow-hidden rounded-3xl border border-red-500/25 bg-black"><iframe className="h-full w-full" src={`https://www.youtube.com/embed/${encodeURIComponent(youtubeVideos[0].id)}?autoplay=1&mute=1&playsinline=1&rel=0`} title={youtubeVideos[0].title} loading="eager" referrerPolicy="origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
            <div><span className="rounded-full bg-red-500/10 px-3 py-1 text-[10px] font-black text-red-300">YOUTUBE · SON VİDEO</span><h2 id="featured-broadcast" className="mt-4 text-2xl font-black sm:text-3xl">{youtubeVideos[0].title}</h2><p className="mt-4 text-xs text-slate-500">{youtubeVideos[0].publishedAt ? new Intl.DateTimeFormat("tr-TR",{dateStyle:"long"}).format(new Date(youtubeVideos[0].publishedAt)) : ""}</p></div>
          </div> : <div className="relative overflow-hidden rounded-3xl border border-red-500/20 bg-[radial-gradient(ellipse_at_50%_0%,rgba(220,38,38,.22),transparent_60%),linear-gradient(135deg,#1a1017,#08090e)] p-7 text-center sm:p-12"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-red-400/40 bg-red-600/15 text-2xl text-red-300">▶</div><p className="mt-5 text-[10px] font-black tracking-[.3em] text-red-300">YAYIN HAZIRLIĞI</p><h2 id="featured-broadcast" className="mt-2 text-2xl font-black sm:text-3xl">İlk yayın çok yakında</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-400">İFŞA TV yayınları burada izlenebilecek. Bu sırada resmî YouTube kanalımızdaki içeriklere göz atabilirsin.</p><a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noreferrer" className="mt-6 inline-flex rounded-full bg-red-600 px-6 py-3 text-sm font-black text-white hover:bg-red-500">YouTube’da izle ↗</a></div>}
        </section>
        <HomeFilmCarousel films={filmCatalog.filter((film) => film.active !== false).sort((a, b) => (b.addedAt ? Date.parse(b.addedAt) : 0) - (a.addedAt ? Date.parse(a.addedAt) : 0)).slice(0, 5)} />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/20 bg-red-500/[.06] p-4"><div><p className="font-black">🎬 Film İzle</p><p className="mt-1 text-xs text-slate-400">Ücretsiz ve açık lisanslı filmler, kaynak ve lisans bilgileriyle.</p></div><Link href="/tv/film-izle" className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-black text-white hover:bg-red-500">Filmleri keşfet ↗</Link></div><YouTubeChannelVideos videos={youtubeVideos} />
        <TvLibrary videos={videos.map(video=>({id:video.id,title:video.title,description:video.description,publishedAt:video.publishedAt.toISOString(),url:`/api/tv/video/${video.storageKey}`}))} />
        <section className="rounded-3xl border border-white/10 bg-white/[.03] p-5 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-7"><div><p className="text-[10px] font-black tracking-[.25em] text-red-300">BİZİ TAKİP ET</p><h2 className="mt-2 text-lg font-black">İFŞA TV yayınlarını kaçırma.</h2><p className="mt-1 text-sm text-slate-400">Yeni içerikler için resmî YouTube kanalımıza göz at.</p></div><a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noreferrer" className="mt-4 inline-flex shrink-0 rounded-xl border border-red-400/30 bg-red-500/10 px-5 py-3 text-sm font-extrabold text-red-200 hover:bg-red-500/20 sm:mt-0">YouTube kanalına git ↗</a></section>
      </div>
    </main>
  );
}
