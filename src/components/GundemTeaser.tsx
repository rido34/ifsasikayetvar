"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Item = { id: string; title: string; url: string; source: string; publishedAt: string | null; summary: string; imageUrl: string | null; kind: "resmi-duyuru" | "sektor-haberi" | "kaynakli-vaka" };
type Payload = { items: Item[] };
export default function GundemTeaser() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let active = true;
    fetch("/api/gundem", { cache: "no-store" }).then((r) => r.ok ? r.json() as Promise<Payload> : null)
      .then((data) => { if (active && data) setItems(data.items.slice(0, 3)); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  if (!items.length) return null;
  return <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="home-gundem-title">
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-indigo-600">Resmî kaynaklardan</p><h2 id="home-gundem-title" className="mt-1 text-xl font-black">Tüketici gündemi</h2></div>
      <Link href="/gundem" className="text-sm font-bold text-indigo-700 hover:underline">Tüm gelişmeleri gör →</Link>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      {items.map((item) => <article key={item.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-36 w-full bg-slate-100 object-cover" />
        ) : <div className="flex h-36 items-center justify-center bg-gradient-to-br from-indigo-950 to-teal-800 text-3xl text-white">🏛️</div>}
        <div className="p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{item.source}</p><h3 className="mt-2 line-clamp-2 text-sm font-extrabold leading-snug group-hover:text-indigo-700">{item.title}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{item.summary}</p>
          <div className="mt-3 border-t border-slate-100 pt-3 text-[10px] leading-4 text-slate-500">
            <span className="font-extrabold text-slate-700">İFŞA ŞİKAYET VAR</span> ·{" "}
            <a href="https://www.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR ana sayfa" className="font-semibold text-indigo-700 hover:underline">Ana sayfa</a>
            {" "}· <a href="https://blog.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR blog" className="font-semibold text-indigo-700 hover:underline">Blog</a>
            {" "}· <a href="https://www.instagram.com/ifsasikayetvar/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Instagram" className="font-semibold text-indigo-700 hover:underline">Instagram</a>
            {" "}· <a href="https://www.tiktok.com/@ifsasikayetvar" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR TikTok" className="font-semibold text-indigo-700 hover:underline">TikTok</a>
            {" "}· <a href="https://www.facebook.com/share/1E4JpLkquv/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Facebook sayfası" className="font-semibold text-indigo-700 hover:underline">Facebook</a>
            {" "}· <a href="https://www.facebook.com/share/g/1MDJQCnGDe/" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR Facebook grubu" className="font-semibold text-indigo-700 hover:underline">Grup</a>
            {" "}· <a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noopener noreferrer" title="İFŞA ŞİKAYET VAR YouTube" className="font-semibold text-indigo-700 hover:underline">YouTube</a>
          </div></div>
      </article>)}
    </div>
  </section>;
}
