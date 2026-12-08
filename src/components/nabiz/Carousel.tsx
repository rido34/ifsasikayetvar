"use client";
import { useRef } from "react";

/** Yatay, parmakla kaydırılan şerit (scroll-snap) + masaüstünde ok düğmeleri. */
export default function Carousel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * Math.min(340, (ref.current?.clientWidth ?? 340) * 0.8), behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="nabiz-scroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3">{children}</div>
      <button aria-label="Geri" onClick={() => go(-1)} className="absolute -left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow-lg ring-1 ring-slate-200 hover:bg-slate-50 lg:grid">‹</button>
      <button aria-label="İleri" onClick={() => go(1)} className="absolute -right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow-lg ring-1 ring-slate-200 hover:bg-slate-50 lg:grid">›</button>
    </div>
  );
}
