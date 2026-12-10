import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { cardInclude } from "@/lib/queries";
import ComplaintCard from "@/components/ComplaintCard";
import { meTooViewer } from "@/lib/metoo-query";
import { appUrl, SITE_NAME, pageAlternates } from "@/config/site";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const category = await db.category.findUnique({ where: { slug: (await params).slug } });
  if (!category) return { title: "Kategori bulunamadı", robots: { index: false, follow: false } };
  const count = await db.complaint.count({ where: { categoryId: category.id, status: "APPROVED", isSample: false } });
  const title = `${category.name} Şikayetleri ve Mağduriyet Bildirimleri`;
  const description = `${category.name} alanındaki ${count} yayınlanmış şikayeti, firma yanıtlarını ve çözülen sorunları inceleyin. Siz de deneyiminizi paylaşın.`;
  return {
    title,
    description,
    alternates: pageAlternates(`/kategori/${category.slug}`),
    robots: count > 0 ? undefined : { index: false, follow: true },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: `/kategori/${category.slug}` },
  };
}

export default async function CategoryLanding({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await db.category.findUnique({ where: { slug } });
  if (!category) notFound();
  const complaints = await db.complaint.findMany({
    where: { categoryId: category.id, status: "APPROVED", isSample: false },
    orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
    take: 30,
    include: cardInclude,
  });
  const { user, mine } = await meTooViewer(complaints.map((c) => c.id));
  const base = appUrl();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Kategoriler", item: `${base}/kategoriler` },
          { "@type": "ListItem", position: 2, name: category.name, item: `${base}/kategori/${category.slug}` },
        ],
      }} />
      <nav className="mb-4 text-sm text-slate-500">
        <Link href="/kategoriler" className="hover:underline">Kategoriler</Link> / {category.name}
      </nav>
      <header className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-950 to-teal-900 p-6 text-white md:p-8">
        <p className="text-sm font-bold text-teal-200">Şikâyet kategorisi</p>
        <h1 className="mt-2 text-3xl font-black">{category.name} Şikayetleri</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-indigo-100">
          {category.name} alanında paylaşılan yayınlanmış kullanıcı deneyimlerini, firmaların yanıtlarını ve çözülen sorunları inceleyin. Yaşadığınız deneyimi paylaşarak diğer tüketicilere yardımcı olabilirsiniz.
        </p>
        <Link href={`/sikayet-yaz?kategori=${category.slug}`} className="mt-5 inline-flex rounded-full bg-amber-300 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-200">Şikayetini paylaş</Link>
      </header>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">Son yayınlanan şikayetler</h2>
        <span className="text-sm text-slate-500">{complaints.length} kayıt gösteriliyor</span>
      </div>
      {complaints.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {complaints.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <h2 className="font-bold">Bu kategoride henüz yayınlanmış şikayet yok</h2>
          <p className="mt-2 text-sm text-slate-500">İlk deneyimi paylaşarak bu sayfanın oluşmasına katkı sağlayabilirsiniz.</p>
        </div>
      )}
      <div className="mt-8">
        <Link href={`/sikayetler?kategori=${category.slug}`} className="font-bold text-indigo-700 hover:underline">Bu kategorideki tüm şikayetleri filtrele →</Link>
      </div>
    </div>
  );
}
