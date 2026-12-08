"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { categoryMatches } from "@/lib/categories";

type C = { id: string; name: string; slug: string; icon: string; groupName?: string | null };

export default function CategorySideList({ categories, current }: { categories: C[]; current?: string }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => categories.filter((c) => categoryMatches({ name: c.name, slug: c.slug, groupName: c.groupName }, q)), [categories, q]);
  return (
    <aside id="kategoriler">
      <div className="mb-3 flex items-end justify-between gap-2">
        <h2 className="font-bold">Kategoriler</h2>
        <Link href="/kategoriler" className="text-xs font-bold text-indigo-700 hover:underline">Tümü</Link>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kategori ara…" className="input mb-2 py-2 text-sm" />
      <div className="card max-h-[28rem] divide-y divide-slate-100 overflow-y-auto text-sm">
        {list.map((c) => (
          <Link key={c.id} href={`/sikayetler?kategori=${c.slug}`} className={`flex gap-2 p-3 hover:bg-slate-50 ${c.slug === current ? "font-bold text-brand-700" : ""}`}>
            <span>{c.icon}</span>{c.name}
          </Link>
        ))}
        {!list.length && <p className="p-3 text-slate-500">Sonuç yok.</p>}
      </div>
    </aside>
  );
}
