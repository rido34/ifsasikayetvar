"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Film } from "@/lib/film-catalog";

export default function HomeFilmCarousel({ films }: { films: Film[] }) {
  const [start, setStart] = useState(0);
  useEffect(() => {
    if (films.length <= 5) return;
    const timer = window.setInterval(() => setStart((current) => (current + 1) % films.length), 4500);
    return () => window.clearInterval(timer);
  }, [films.length]);
  if (!films.length) return null;
  const visible = Array.from({ length: Math.min(5, films.length) }, (_, index) => films[(start + index) % films.length]);
  return (
    <section className="relative mx-auto mt-7 max-w-6xl overflow-hidden rounded-[1.7rem] bg-[radial-gradient(ellipse_at_15%_0%,rgba(244,63,94,.20),transparent_48%),linear-gradient(120deg,#17143d,#171b50_55%,#102f55)] px-3 py-5 text-white shadow-xl shadow-indigo-950/20 sm:mt-9 sm:px-5 sm:py-6" aria-labelledby="home-latest-films" data-testid="home-film-carousel">
      <div className="mb-4 flex items-center justify-between gap-2 px-1">
        <h2 id="home-latest-films" className="flex items-center gap-2 text-base font-black sm:text-xl"><span aria-hidden>🎬</span> Son Eklenen Filmler</h2>
        <Link href="/tv/film-izle" className="shrink-0 text-[11px] font-extrabold text-white/90 transition hover:text-amber-300 sm:text-sm">Tüm Filmler <span aria-hidden>→</span></Link>
      </div>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
        {visible.map((film, index) => (
          <Link key={film.id} href={`/tv/film-izle/${film.id}`} className="group relative w-[112px] shrink-0 overflow-hidden rounded-xl border border-white/30 bg-slate-900 shadow-lg shadow-black/30 transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_0_22px_rgba(251,191,36,.3)] sm:w-[150px] sm:rounded-2xl" aria-label={`${film.title} filmini keşfet`}>
            <div className="relative aspect-[3/4] overflow-hidden">
              {film.posterUrl ? <img src={film.posterUrl} alt={`${film.title} film afişi`} loading={index > 2 ? "lazy" : "eager"} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-rose-900 to-amber-700" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
              <div className="absolute inset-x-1 bottom-2 text-center sm:bottom-3">
                <p className="line-clamp-2 text-[9px] font-black leading-tight text-white drop-shadow sm:text-sm">{film.title}</p>
                <span className="mt-1.5 inline-flex items-center justify-center rounded-full border border-white/30 bg-red-600/90 px-2 py-1 text-[8px] font-black text-white shadow-md sm:px-3 sm:text-[10px]">▶ İzle</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {films.length > 5 && <div className="mt-3 flex justify-center gap-1.5" aria-label="Film sırası">{films.map((film, index) => <button key={film.id} type="button" aria-label={`${index + 1}. film grubunu göster`} onClick={() => setStart(index)} className={`h-2 rounded-full transition-all ${index === start ? "w-5 bg-rose-500" : "w-2 bg-white/35 hover:bg-white/70"}`} />)}</div>}
    </section>
  );
}
