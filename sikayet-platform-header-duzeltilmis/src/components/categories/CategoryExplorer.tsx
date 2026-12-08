"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { categoryMatches, groupCategories } from "@/lib/categories";

export type ExplorerCat = { id: string; name: string; slug: string; icon: string; groupName: string; count: number };

export default function CategoryExplorer({ categories }: { categories: ExplorerCat[] }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const list = categories.filter((c) => categoryMatches(c, q));
    return groupCategories(list);
  }, [categories, q]);
  const shown = groups.reduce((n, [, list]) => n + list.length, 0);

  return (
    <div>
      <div className="relative max-w-xl">
        <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg">🔎</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kategori ara (ör. banka, kargo, otel)…" className="input w-full pl-11" data-testid="category-page-search" />
      </div>
      <p className="mt-3 text-sm text-slate-500">{shown} / {categories.length} kategori</p>
      {groups.length ? groups.map(([group, list]) => (
        <section key={group} className="mt-8">
          <h2 className="mb-3 text-lg font-black text-slate-800">{group}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {list.map((c) => (
              <Link key={c.id} href={`/sikayetler?kategori=${c.slug}`} className="card flex items-center gap-3 p-3.5 hover:border-indigo-400">
                <span className="text-2xl">{c.icon}</span>
                <span>
                  <span className="block text-sm font-semibold leading-snug">{c.name}</span>
                  <span className="text-xs text-slate-400">{c.count} şikayet</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )) : <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm text-slate-600">Bu aramaya uyan kategori yok.</p>}
    </div>
  );
}
