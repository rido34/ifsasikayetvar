"use client";

import Link from "next/link";

export default function PetitionCta() {
  return (
    <section className="mx-auto my-8 w-full max-w-6xl px-4" aria-labelledby="petition-cta-title">
      <div className="petition-cta relative isolate flex flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl border border-red-500/30 bg-[#07090e] p-5 text-white shadow-[0_18px_55px_rgba(0,0,0,.22)] sm:flex-row sm:items-center sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_50%,rgba(220,38,38,.18),transparent_55%)]" />
        <div className="relative">
          <span className="inline-flex rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1 text-[10px] font-extrabold tracking-[.16em] text-red-200">ÜCRETSİZ · ÜYELİK GEREKMEZ</span>
          <h2 id="petition-cta-title" className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Hakkınızı arayın</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Derdinizi yazın, resmî dilekçeniz 2 dakikada hazır olsun.</p>
        </div>
        <Link href="/dilekce" aria-label="Ücretsiz dilekçenizi hazırlamak için dilekçe sayfasına gidin" className="petition-cta-button group relative isolate inline-flex min-h-14 w-full shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-red-700 via-red-600 to-rose-500 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_8px_24px_rgba(220,38,38,.28)] transition duration-200 hover:scale-[1.04] hover:brightness-125 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300/50 sm:w-auto">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-full border border-red-200/50 opacity-40 animate-ping motion-reduce:animate-none" />
          <span aria-hidden="true" className="petition-cta-shine pointer-events-none absolute inset-y-0 left-0 -z-0 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/55 to-transparent" />
          <span className="relative">Dilekçemi Hazırla <span aria-hidden="true">→</span></span>
        </Link>
      </div>
      <style jsx global>{'
        @keyframes petition-cta-shine { 0% { transform: translateX(-160%) skewX(-20deg); } 55%, 100% { transform: translateX(460%) skewX(-20deg); } }
        @keyframes petition-cta-glow { 0%, 100% { box-shadow: 0 8px 24px rgba(220,38,38,.25), 0 0 0 0 rgba(220,38,38,.12); } 50% { box-shadow: 0 10px 32px rgba(220,38,38,.42), 0 0 28px 4px rgba(220,38,38,.12); } }
        .petition-cta-button { animation: petition-cta-glow 3s ease-in-out infinite; }
        .petition-cta-shine { animation: petition-cta-shine 3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .petition-cta-button, .petition-cta-shine, .petition-cta-button > span:first-child { animation: none !important; } }
      '}</style>
    </section>
  );
}
