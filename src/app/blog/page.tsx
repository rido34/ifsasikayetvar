import type { Metadata } from "next";
import Link from "next/link";
import { appUrl, pageAlternates } from "@/config/site";
import { blogArticlesPage } from "@/lib/rawdb";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Blog — Tüketici Hakları ve Şikâyet Rehberleri",
  description: "Tüketici hakları, para iadesi, banka, kargo, kira ve hizmet sorunları hakkında güncel rehberler.",
  alternates: pageAlternates("/blog"),
  openGraph: { type: "website", title: "Blog — Tüketici Hakları ve Şikâyet Rehberleri", description: "Tüketici hakları ve şikâyet rehberleri.", url: "/blog" },
};

type Props = { searchParams: Promise<{ kategori?: string; sayfa?: string }> };
export default async function BlogPage({ searchParams }: Props) {
  const params = await searchParams;
  const category = params.kategori || "";
  const page = Math.max(1, Number(params.sayfa) || 1);
  const limit = 12;
  const data = await blogArticlesPage({ category, offset: (page - 1) * limit, limit });
  const pages = Math.max(1, Math.ceil(data.total / limit));
  const base = appUrl().replace(/\/$/, "");
  return <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500"><Link href="/">Ana Sayfa</Link> <span aria-hidden="true">›</span> Blog</nav>
    <header className="mb-7 rounded-3xl bg-gradient-to-br from-rose-950 via-rose-800 to-orange-600 p-6 text-white sm:p-9">
      <p className="text-sm font-bold uppercase tracking-[.18em] text-rose-100">İFŞA Şikayetvar</p>
      <h1 className="mt-2 text-3xl font-black sm:text-4xl">Tüketici Hakları Blogu</h1>
      <p className="mt-3 max-w-2xl text-rose-50">Haklarınızı öğrenin, yaşadığınız sorunlarda doğru adımları atın.</p>
    </header>
    <div className="mb-6 flex flex-wrap gap-2" aria-label="Kategori filtreleri">
      <Link href="/blog" className={`rounded-full border px-4 py-2 text-sm font-semibold ${!category ? "border-rose-700 bg-rose-700 text-white" : "border-slate-200 bg-white text-slate-700"}`}>Tümü</Link>
      {data.categories.map((c) => <Link key={c} href={`/blog?kategori=${encodeURIComponent(c)}`} className={`rounded-full border px-4 py-2 text-sm font-semibold ${category === c ? "border-rose-700 bg-rose-700 text-white" : "border-slate-200 bg-white text-slate-700"}`}>{c}</Link>)}
    </div>
    <p className="mb-4 text-sm text-slate-500">{data.total} yazı {category ? `· ${category}` : ""}</p>
    {data.articles.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.articles.map((a) => <article key={a.slug} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <div className="mb-3 flex items-center justify-between gap-3"><span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{a.category}</span><time className="text-xs text-slate-500" dateTime={a.publishedAt}>{a.publishedAt}</time></div>
        <h2 className="text-lg font-extrabold leading-snug text-slate-900"><Link href={`/blog/${a.slug}`} className="hover:text-rose-700">{a.title}</Link></h2>
        <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{a.description}</p>
        <Link href={`/blog/${a.slug}`} className="mt-5 inline-flex items-center font-bold text-rose-700">Yazıyı oku <span aria-hidden="true" className="ml-1">→</span></Link>
      </article>)}
    </div> : <p className="rounded-2xl border border-slate-200 p-8 text-center text-slate-600">Bu kategoride henüz yazı bulunmuyor.</p>}
    {pages > 1 && <nav aria-label="Sayfalama" className="mt-8 flex flex-wrap justify-center gap-2">
      {page > 1 && <Link className="rounded-lg border px-4 py-2" href={`/blog?${category ? "kategori="+encodeURIComponent(category)+"&" : ""}sayfa=${page-1}`}>← Önceki</Link>}
      <span className="px-3 py-2 text-sm text-slate-600">{page} / {pages}</span>
      {page < pages && <Link className="rounded-lg border px-4 py-2" href={`/blog?${category ? "kategori="+encodeURIComponent(category)+"&" : ""}sayfa=${page+1}`}>Sonraki →</Link>}
    </nav>}
  </div>;
}
