import Link from "next/link";
import { notFound } from "next/navigation";
import { getFilmCatalog } from "@/lib/film-catalog";
import FilmPromoAd from "@/components/FilmPromoAd";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = (await getFilmCatalog()).find((item) => item.id === slug);
  return film ? { title: `${film.title} Full İzle | İFŞA TV`, description: film.descriptions?.tr || film.synopsis, alternates: { canonical: `/tv/film-izle/${film.id}` } } : {};
}

const posterStyles: Record<string, string> = {
  "big-buck-bunny": "from-emerald-950 via-green-800 to-amber-700",
  sintel: "from-indigo-950 via-violet-900 to-rose-800",
  "tears-of-steel": "from-slate-950 via-sky-900 to-orange-700",
  "elephants-dream": "from-zinc-950 via-stone-800 to-amber-900",
  spring: "from-teal-950 via-emerald-800 to-lime-700",
};

export default async function FilmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = (await getFilmCatalog()).find((item) => item.id === slug);
  if (!film) notFound();
  return <main className="min-h-screen bg-[#080a12] text-white">
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6">
      <Link href="/tv/film-izle" className="text-xs font-bold text-slate-400 hover:text-white">← Film kataloğuna dön</Link>
      <div className="mt-5"><FilmPromoAd /></div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[190px_minmax(0,1fr)_190px] xl:items-start"><div className="hidden xl:block"><FilmPromoAd placement="rail" /></div>
      <article className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[.035] shadow-2xl shadow-black/30">
        <div className={`relative flex min-h-[440px] items-end overflow-hidden bg-gradient-to-br ${posterStyles[film.id]} p-7 sm:min-h-[560px] sm:p-12`}>
          {film.posterUrl && <img src={film.posterUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/15" />
          <div className="absolute inset-5 rounded-[1.5rem] border border-white/20" />
          <div className="relative z-10 max-w-2xl">
            <p className="text-[10px] font-black tracking-[.35em] text-white/70">🍿 İFŞA TV SİNEMA · {film.year}</p>
            <h1 className="mt-5 text-5xl font-black leading-[.95] tracking-tight sm:text-7xl">{film.title}</h1>
            <p className="mt-5 text-sm font-semibold text-white/80">{film.genre} <span className="mx-2">·</span> {film.duration}</p>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/90">{film.synopsis}</p>
            <Link href={`/tv/film-izle/${film.id}/izle`} className="mt-8 inline-flex items-center gap-3 rounded-full bg-amber-300 px-7 py-4 text-sm font-black text-[#241704] shadow-[0_0_14px_rgba(250,204,21,.65),0_0_34px_rgba(245,158,11,.35)] transition hover:scale-105 hover:shadow-[0_0_22px_rgba(250,204,21,.9),0_0_48px_rgba(245,158,11,.55)]">▶ Filmi İzle</Link>
          </div>
        </div>
        <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div><p className="text-[10px] font-black tracking-[.2em] text-amber-300">FİLM HAKKINDA</p><p className="mt-2 text-sm leading-6 text-slate-300">{film.tagline}</p>
            <div className="mt-5 space-y-4">
              {([
                ["Türkçe", "tr"], ["English", "en"], ["العربية", "ar"], ["Русский", "ru"],
              ] as const).map(([label, key]) => {
                const description = film.descriptions?.[key];
                return description ? <section key={key} lang={key} dir={key === "ar" ? "rtl" : "ltr"} className="rounded-xl border border-white/10 bg-black/20 p-4">
                  <h2 className="text-[10px] font-black tracking-[.18em] text-amber-300">{label}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{description}</p>
                </section> : null;
              })}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-xs leading-6 text-slate-400"><b className="text-white">Lisans ve kaynak</b><p className="mt-1">{film.credit}</p><p>Creative Commons: <a className="text-amber-300 underline" href={film.licenseUrl} target="_blank" rel="noreferrer">{film.license}</a></p><p>Orijinal yapım: <a className="text-amber-300 underline" href={film.source} target="_blank" rel="noreferrer">Blender Foundation / Blender Studio</a></p>{film.posterCredit && film.posterSource && <p className="mt-4 border-t border-white/10 pt-3">Afiş görseli: {film.posterCredit}. <a className="text-amber-300 underline" href={film.posterSource} target="_blank" rel="noreferrer">Kaynak</a>{film.posterLicenseUrl && <> · <a className="text-amber-300 underline" href={film.posterLicenseUrl} target="_blank" rel="noreferrer">Afiş lisansı</a></>}</p>}</div>
        </div>
      </article>
      <div className="hidden xl:block"><FilmPromoAd placement="rail" /></div></div>
      <div className="mt-6"><FilmPromoAd placement="inline" /></div>
    </div>
  </main>;
}
