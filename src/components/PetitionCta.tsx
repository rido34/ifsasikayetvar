import Link from "next/link";

export default function PetitionCta() {
  return <section className="mx-auto my-8 w-full max-w-6xl px-4">
    <div className="relative overflow-hidden rounded-3xl border border-rose-500/70 bg-[#080b14] px-5 py-8 text-center text-white shadow-[0_0_35px_rgba(225,29,72,0.18)] sm:px-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(225,29,72,0.18),transparent_65%)] motion-safe:animate-pulse" />
      <div className="relative">
        <p className="text-xs font-black tracking-[0.2em] text-rose-300">ÜCRETSİZ · ÜYELİK GEREKMEZ</p>
        <Link href="/dilekce" className="group relative mt-4 inline-flex min-h-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-rose-700 to-red-500 px-8 py-4 text-xl font-black shadow-[0_0_28px_rgba(244,63,94,0.35)] transition hover:scale-[1.02] motion-safe:animate-pulse focus:outline-none focus:ring-4 focus:ring-rose-300/50">
          <span aria-hidden className="absolute -inset-2 rounded-2xl border border-rose-300/60 motion-safe:animate-ping motion-reduce:animate-none" />
          <span aria-hidden className="absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/25 blur-md motion-safe:animate-[petition-shine_3s_ease-in-out_infinite] motion-reduce:animate-none" />
          <span className="relative">Dilekçemi Hazırla →</span>
        </Link>
        <p className="mt-4 text-sm text-slate-300">Derdinizi yazın, resmî dilekçeniz 2 dakikada hazır olsun.</p>
      </div>
      <style jsx>{`@keyframes petition-shine { 0%,100% { transform:translateX(0) skewX(-20deg); opacity:0 } 35% { opacity:.9 } 70% { transform:translateX(520%) skewX(-20deg); opacity:0 } } @media (prefers-reduced-motion: reduce) { section *, section *::before, section *::after { animation:none !important; transition:none !important } }`}</style>
    </div>
  </section>;
}
