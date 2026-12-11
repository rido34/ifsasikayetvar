import Link from "next/link";
import { notFound } from "next/navigation";
import { films } from "@/lib/film-catalog";
import FilmPromoAd from "@/components/FilmPromoAd";

export const dynamic = "force-static";
export function generateStaticParams() { return films.map((film) => ({ slug: film.id })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = films.find((item) => item.id === slug);
  return film ? { title: `${film.title} – İzle | İFŞA TV`, robots: { index: false, follow: true } } : {};
}

export default async function FilmWatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = films.find((item) => item.id === slug);
  if (!film) notFound();
  return <main className="flex min-h-screen flex-col bg-black text-white">
    <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-8">
      <Link href={`/tv/film-izle/${film.id}`} className="text-xs font-bold text-slate-300 hover:text-white">← Film bilgilerine dön</Link>
      <p className="text-xs font-black tracking-[.2em] text-amber-300">🍿 İFŞA TV SİNEMA</p>
      <Link href="/tv/film-izle" className="text-xs font-bold text-slate-400 hover:text-white">Tüm filmler</Link>
    </header>
    <div className="mx-auto w-full max-w-[1440px] px-3 pt-5 sm:px-6"><FilmPromoAd /></div>
    <section className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-5 px-3 py-8 sm:px-6 xl:grid-cols-[190px_minmax(0,1fr)_190px] xl:items-center">
      <div className="hidden xl:block"><FilmPromoAd placement="rail" /></div>
      <div className="min-w-0">
      <div className="mb-4"><h1 className="text-xl font-black sm:text-2xl">{film.title}</h1><p className="mt-1 text-xs text-slate-400">{film.year} · {film.genre} · {film.duration}</p></div>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-black/50">
        <video key={film.file} controls autoPlay playsInline preload="metadata" className="aspect-video w-full bg-black" src={`/api/tv/video/${film.file}`} aria-label={film.title} />
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">{film.credit} · {film.license}</p>
      </div>
      <div className="hidden xl:block"><FilmPromoAd placement="rail" /></div>
    </section>
    <div className="mx-auto mb-8 w-full max-w-[1440px] px-3 sm:px-6"><FilmPromoAd placement="inline" /></div>
  </main>;
}
