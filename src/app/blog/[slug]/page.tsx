import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageAlternates } from "@/config/site";
import { blogArticle, relatedBlogArticles } from "@/lib/rawdb";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const base = "https://ifsasikayetvar.com";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await blogArticle(slug);
  if (!article) return { title: "Yazı bulunamadı" };
  const path = `/blog/${article.slug}`;
  const pageTitle = article.title.replace(/\s*\|\s*İfşa Şikayetvar(?:\s*\|\s*İfşa Şikayetvar)*$/i, "").trim();
  return {
    title: pageTitle,
    description: article.description,
    alternates: pageAlternates(path),
    openGraph: { type: "article", title: pageTitle, description: article.description, url: path, publishedTime: article.publishedAt, siteName: "İfşa Şikayetvar", locale: "tr_TR", images: [{ url: `${base}/og-image.jpg`, width: 1200, height: 630, alt: pageTitle }] },
    twitter: { card: "summary_large_image", title: pageTitle, description: article.description, images: [`${base}/og-image.jpg`] },
  };
}
function safeJson(value: unknown) { return JSON.stringify(value).replace(/</g, "\\u003c"); }
export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await blogArticle(slug);
  if (!article) notFound();
  const related = await relatedBlogArticles(article.slug, article.category, 3);
  let faq: { name?: string; acceptedAnswer?: { text?: string } }[] = [];
  try { const parsed = JSON.parse(article.faq || "[]"); faq = Array.isArray(parsed) ? parsed : []; } catch { faq = []; }
  const canonical = `${base}/blog/${article.slug}`;
  const articleLd = { "@context": "https://schema.org", "@type": "Article", headline: article.title, description: article.description, datePublished: article.publishedAt, dateModified: article.publishedAt, inLanguage: "tr-TR", mainEntityOfPage: canonical, author: { "@type": "Organization", name: "İfşa Şikayetvar" }, publisher: { "@type": "Organization", name: "İfşa Şikayetvar" } };
  const crumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Ana Sayfa", item: base }, { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` }, { "@type": "ListItem", position: 3, name: article.title, item: canonical }] };
  const faqLd = faq.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.name || "", acceptedAnswer: { "@type": "Answer", text: f.acceptedAnswer?.text || "" } })) } : null;
  return <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(articleLd) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(crumbLd) }} />
    {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(faqLd) }} />}
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-slate-500"><Link href="/">Ana Sayfa</Link> <span aria-hidden="true">›</span> <Link href="/blog">Blog</Link> <span aria-hidden="true">›</span> {article.category}</nav>
    <header className="mb-7 border-b border-slate-200 pb-6">
      <Link href={`/blog?kategori=${encodeURIComponent(article.category)}`} className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{article.category}</Link>
      <h1 className="mt-4 text-3xl font-black leading-tight text-slate-950 sm:text-4xl">{article.title}</h1>
      <p className="mt-3 text-lg leading-7 text-slate-600">{article.description}</p>
      <time className="mt-4 block text-sm text-slate-500" dateTime={article.publishedAt}>{article.publishedAt}</time>
    </header>
    <div className="blog-article-content prose prose-slate max-w-none prose-headings:font-extrabold prose-a:text-rose-700 prose-img:rounded-xl" dangerouslySetInnerHTML={{ __html: article.body }} />
    {faq.length > 0 && <section className="mt-9 border-t border-slate-200 pt-7"><h2 className="text-2xl font-black">Sıkça Sorulan Sorular</h2><div className="mt-4 space-y-4">{faq.map((f, i) => <details key={i} className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer font-bold text-slate-900">{f.name}</summary><p className="mt-3 leading-7 text-slate-700">{f.acceptedAnswer?.text}</p></details>)}</div></section>}
    <section className="mt-10 rounded-2xl bg-rose-950 p-6 text-center text-white sm:p-8"><h2 className="text-2xl font-black">Sorununuzu çözüme taşıyın</h2><p className="mt-2 text-rose-100">Hakkınızı aramak için ilk adımı atın.</p><Link href="/dilekce" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 font-extrabold text-rose-900 shadow hover:bg-rose-50">Hakkınızı arayın — dilekçeniz 2 dakikada hazır</Link></section>
    {related.length > 0 && <section className="mt-10"><h2 className="text-2xl font-black text-slate-900">İlgili yazılar</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{related.map((r) => <Link key={r.slug} href={`/blog/${r.slug}`} className="rounded-xl border border-slate-200 p-4 hover:border-rose-300"><span className="text-xs font-bold text-rose-700">{r.category}</span><span className="mt-2 block font-bold text-slate-900">{r.title}</span><span className="mt-2 block text-sm text-slate-600">{r.description}</span></Link>)}</div></section>}
  </div>;
}
