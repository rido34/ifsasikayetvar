import Link from "next/link";
import { getFilmCatalog } from "@/lib/film-catalog";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Ücretsiz ve Açık Lisanslı Filmler | İFŞA TV",
  description: "İFŞA TV Film İzle: Ücretsiz kısa filmleri keşfet. Her film için ayrı tanıtım ve izleme sayfası.",
  alternates: { canonical: "/tv/film-izle" },
};

const posterStyles = [
  "from-emerald-950 via-green-800 to-amber-700",
  "from-indigo-950 via-violet-900 to-rose-800",
  "from-slate-950 via-sky-900 to-orange-700",
  "from-zinc-950 via-stone-800 to-amber-900",
  "from-teal-950 via-emerald-800 to-lime-700",
];

export default async function FilmIzlePage() {
  const films = (await getFilmCatalog()).filter((film) => film.active !== false);
  return <main className="min-h-screen bg-[#080a12] text-white">
    <section className="border-b border-red-950/70 bg-[radial-gradient(ellipse_at_50%_0%,rgba(185,28,28,.3),transparent_60%),linear-gradient(180deg,#1b0c12,#080a12)]">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14">
        <Link href="/tv" className="text-xs font-bold text-slate-400 hover:text-white">← İFŞA TV</Link>
        <p className="mt-7 text-[10px] font-black tracking-[.3em] text-amber-300">🍿 İFŞA TV SİNEMA</p>
        <h1 className="mt-2 text-4xl font-black sm:text-6xl">FİLM <span className="text-red-500">İZLE</span></h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">Filmini seç, özel sayfasını keşfet ve keyifle izle. Ücretsiz ve açık lisanslı kısa filmler.</p>
      </div>
    </section>
    <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
      {films.map((film, index) => <Link key={film.id} href={`/tv/film-izle/${film.id}`} className="group overflow-hidden rounded-3xl border border-white/10 bg-white/[.035] shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-amber-300/50 hover:shadow-amber-950/30">
        <div className={`relative flex aspect-[3/4] items-end overflow-hidden bg-gradient-to-br ${posterStyles[index % posterStyles.length]} p-6`}>
          {film.posterUrl && <img src={film.posterUrl} alt={`${film.title} resmî film afişi`} className="absolute inset-0 h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/10" />
          <div className="absolute inset-4 rounded-2xl border border-white/20" />
          <div className="relative z-10">
            <p className="mb-3 text-[9px] font-black tracking-[.35em] text-white/85">İFŞA TV SİNEMA · {film.year}</p>
            <h2 className="max-w-sm text-4xl font-black leading-[.95] tracking-tight drop-shadow-lg">{film.title}</h2>
            <p className="mt-4 text-xs font-bold text-white/80">{film.genre}</p>
          </div>
          <span className="absolute right-6 top-6 rounded-full border border-white/30 bg-black/30 px-3 py-1 text-[10px] font-black backdrop-blur">🍿 FİLMİ KEŞFET</span>
        </div>
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400"><span>{film.year} · {film.duration}</span><span>{film.license}</span></div>
          <p className="text-sm leading-6 text-slate-300">{film.tagline}</p>
          <span className="inline-flex rounded-full bg-amber-300 px-4 py-2 text-xs font-black text-[#241704] transition group-hover:shadow-[0_0_18px_rgba(250,204,21,.6)]">Filmin sayfasına git →</span>
        </div>
      </Link>)}
    </section>
    <footer className="border-t border-white/10 px-4 py-7 text-center text-xs text-slate-500">© İFŞA Şikayetvar · Film hakları ilgili yapımcılarına aittir. Lisans ve atıf bilgileri her film için ayrı ayrı gösterilir.</footer>
  </main>;
}
