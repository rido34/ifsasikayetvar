"use client";
import { useEffect, useState } from "react";

/** Başlıktaki "yaz." sözcüğünü daktilo gibi değiştirir. Sunucu çıktısı ve ekran okuyucu hep ilk sözcüğü ("yaz.") görür; hareket azaltma açıksa sabit kalır. */
export default function RotatingWord({ words }: { words: string[] }) {
  const [text, setText] = useState(words[0]);
  const [animating, setAnimating] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnimating(true);
    let i = 0, n = words[0].length, dir = -1, t: ReturnType<typeof setTimeout>;
    t = setTimeout(function step() {
      n += dir;
      setText(words[i % words.length].slice(0, n));
      let wait = dir > 0 ? 110 : 55;
      if (dir > 0 && n >= words[i % words.length].length) { dir = -1; wait = 2200; }
      else if (dir < 0 && n <= 0) { dir = 1; i++; wait = 300; }
      t = setTimeout(step, wait);
    }, 2600);
    return () => clearTimeout(t);
  }, [words]);
  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden className="inline-block">{text}{animating && <span className="hero-caret ml-0.5 inline-block w-[0.07em] translate-y-[0.08em] self-end bg-amber-300 align-baseline" style={{ height: "0.85em" }} />}</span>
    </>
  );
}
