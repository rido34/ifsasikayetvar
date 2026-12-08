"use client";
import { useEffect, useRef, useState } from "react";

const fmt = new Intl.NumberFormat("tr-TR");

/** Değer değişince eski değerden yenisine akıcı sayar. İlk açılışta 0'dan sayar. "Hareketi azalt" tercihinde doğrudan gösterir. */
export default function AnimatedNumber({ value, suffix = "", dash = false }: { value: number; suffix?: string; dash?: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = first.current ? 0 : from.current;
    first.current = false;
    if (reduce || start === value) { from.current = value; setShown(value); return; }
    const t0 = performance.now();
    const dur = 1100;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const v = Math.round(start + (value - start) * e);
      from.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  if (dash) return <span className="tabular-nums">—</span>;
  return <span className="tabular-nums">{fmt.format(shown)}{suffix}</span>;
}
