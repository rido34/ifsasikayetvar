import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { appUrl, pageAlternates } from "@/config/site";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Firma Rehberi ve Şikâyetleri",
  description: "Firmaları alfabetik sırayla veya haklarında yayımlanan şikâyet sayısına göre inceleyin. Firma profillerine, müşteri deneyimlerine ve çözüm oranlarına ulaşın.",
  alternates: pageAlternates("/firma"),
};

export default async function FirmsIndexPage() {
  const rows = await db.company.findMany({
    where: { slug: { notIn: ["misafir-firma-onay-bekliyor", "diger", "https-www-mobilbahis9332-com"] } },
    select: {
      id: true, name: true, slug: true, claimed: true,
      _count: { select: { complaints: { where: { status: "APPROVED", isSample: false } } } },
    },
  });
  const firms = rows.filter((f) => !["misafir-firma-onay-bekliyor", "diger", "https-www-mobilbahis9332-com"].includes(f.slug) && !f.slug.startsWith("ornek-demo-"));
  const alphabetical = [...firms].sort((a, b) => a.name.localeCompare(b.name, "tr"));
  const popular = [...firms].sort((a, b) => b._count.complaints - a._count.complaints || a.name.localeCompare(b.name, "tr"));
  const base = appUrl().replace(/\/$/, "");
  const list = (items: typeof firms) => (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((f) => <li key={f.id}>
        <Link href={`/firma/${f.slug}`} className="card flex h-full items-center justify-between gap-3 p-4 transition hover:border-brand-300 hover:shadow-sm">
          <span className="font-semibold text-slate-800">{f.name}{f.claimed && <span className="ml-1 text-teal-600" aria-label="Onaylı firma">✔</span>}</span>
          <span className="shrink-0 text-xs text-slate-500">{f._count.complaints} şikâyet</span>
        </Link>
      </li>)}
    </ul>
  );
  return <main className="mx-auto max-w-6xl px-4 py-8">
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Firma Rehberi", url: `${base}/firma`, mainEntity: { "@type": "ItemList", numberOfItems: firms.length, itemListElement: popular.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: f.name, url: `${base}/firma/${f.slug}` })) } }} />
    <header className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-brand-700">İFŞA Şikayetvar</p><h1 className="mt-2 text-3xl font-black">Firma Rehberi ve Şikâyetleri</h1><p className="mt-2 text-slate-600">{firms.length} firma profilini inceleyin; yayımlanan şikâyetleri, firma yanıtlarını ve çözüm durumlarını takip edin.</p></header>
    <section className="mb-10"><h2 className="mb-4 text-xl font-extrabold">En çok şikâyet alan firmalar</h2>{list(popular)}</section>
    <section><h2 className="mb-4 text-xl font-extrabold">Firmalar (A–Z)</h2>{list(alphabetical)}</section>
    {!firms.length && <p className="card p-6 text-center text-slate-500">Henüz firma profili bulunmuyor.</p>}
  </main>;
}
