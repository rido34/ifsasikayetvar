import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { cardInclude } from "@/lib/queries";
import { companyScoreInput } from "@/lib/rawdb";
import { computeScorecard } from "@/lib/scorecard";
import FirmScorecard from "@/components/FirmScorecard";
import { PremiumFirmBadge } from "@/components/PremiumFirm";
import { activeTier, tierRank } from "@/lib/plans";
import ComplaintCard from "@/components/ComplaintCard";
import { meTooViewer } from "@/lib/metoo-query";
import CompanyAvatar from "@/components/CompanyAvatar";
import JsonLd from "@/components/JsonLd";
import ShareButtons from "@/components/ShareButtons";
import { appUrl, SITE_NAME, pageAlternates } from "@/config/site";
import { excerpt } from "@/lib/util";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 15;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await db.company.findUnique({ where: { slug: (await params).slug } });
  if (!f) return { title: "Firma bulunamadı", robots: { index: false, follow: false } };
  const [total, resolved] = await Promise.all([
    db.complaint.count({ where: { companyId: f.id, status: "APPROVED", isSample: false } }),
    db.complaint.count({ where: { companyId: f.id, status: "APPROVED", isSample: false, resolved: true } }),
  ]);
  const rate = total ? Math.round((resolved / total) * 100) : 0;
  const title = `${f.name} Şikayetleri ve Yorumları | ${SITE_NAME}`;
  const description = excerpt(`${f.name} hakkında ${total} yayınlanmış şikâyet. Çözüm oranı %${rate}. Firma yanıtlarını, müşteri deneyimlerini ve güncel şikâyetleri inceleyin.`, 155);
  return {
    title, description, alternates: pageAlternates(`/firma/${f.slug}`),
    openGraph: { type: "website", siteName: SITE_NAME, locale: "tr_TR", title, description, url: `/firma/${f.slug}` },
    twitter: { card: "summary", title, description },
  };
}

export default async function CompanyPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const requestedPage = Number((await searchParams).page || 1);
  const page = Number.isFinite(requestedPage) ? Math.max(1, Math.floor(requestedPage)) : 1;
  const f = await db.company.findUnique({ where: { slug } });
  if (!f) notFound();

  const where = { companyId: f.id, status: "APPROVED", isSample: false } as const;
  const [total, resolved, latest, scoreIn, categoryGroups] = await Promise.all([
    db.complaint.count({ where }),
    db.complaint.count({ where: { ...where, resolved: true } }),
    db.complaint.findFirst({ where, orderBy: { approvedAt: "desc" }, select: { approvedAt: true, createdAt: true } }),
    companyScoreInput(f.id),
    db.complaint.groupBy({ by: ["categoryId"], where, _count: { _all: true }, orderBy: { _count: { categoryId: "desc" } } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const [complaints, categories] = await Promise.all([
    db.complaint.findMany({ where, orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }], skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE, include: cardInclude }),
    db.category.findMany({ where: { id: { in: categoryGroups.map((x) => x.categoryId) } }, select: { id: true, name: true } }),
  ]);
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const { user, mine } = await meTooViewer(complaints.map((c) => c.id));
  const score = computeScorecard(scoreIn);
  const tier = activeTier(f);
  const premium = tier !== null;
  const highlighted = tierRank(tier) >= 2;
  const cover = premium && f.coverKey ? f.coverKey : null;
  const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
  const canonical = `${appUrl()}/firma/${f.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Firmalar", item: `${appUrl()}/firma` },
        { "@type": "ListItem", position: 2, name: f.name, item: canonical },
      ] }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: f.name, url: canonical,
        ...(f.website ? { sameAs: [f.website] } : {}),
        ...(f.logoKey ? { logo: `${appUrl()}/api/logo/${f.logoKey}` } : {}),
        ...(f.description ? { description: f.description } : {}),
        ...(scoreIn.rated > 0 && scoreIn.avgRating != null ? { aggregateRating: { "@type": "AggregateRating", ratingValue: scoreIn.avgRating, ratingCount: scoreIn.rated, bestRating: 5, worstRating: 1 } } : {}),
      }} />
      <div className={`card overflow-hidden ${highlighted ? "ring-2 ring-violet-200" : ""}`} data-testid="firm-header">
        {cover && <img src={`/api/kapak/${cover}`} alt={`${f.name} kapak görseli`} className="aspect-[3/1] w-full object-cover" />}
        <div className={`p-6 md:flex md:gap-6 md:p-8 ${cover ? "pt-0 md:items-start md:pt-0" : "md:items-center"}`}>
          <CompanyAvatar name={f.name} logoKey={f.logoKey} className={`h-20 w-20 rounded-2xl text-3xl ${cover ? "relative z-10 -mt-10 ring-4 ring-white md:-mt-10" : ""}`} tone="bg-brand-50 text-brand-700" />
          <div className="mt-4 flex-1 md:mt-0">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold md:text-3xl">{f.name} Şikayetleri {tier && <PremiumFirmBadge tier={tier} />}</h1>
            {f.claimed ? <p className="mt-1 text-sm font-semibold text-brand-700">✔ Onaylı firma hesabı: şikâyetlere resmi olarak cevap veriyor</p> : <p className="mt-1 text-sm text-slate-500">Bu firma sayfası henüz sahiplenilmedi.</p>}
            {f.description && <p className="mt-2 text-sm text-slate-600">{f.description}</p>}
            {f.website && <a href={f.website} rel="nofollow noopener" target="_blank" className="mt-1 inline-block text-sm text-brand-700">{f.website}</a>}
          </div>
          <div className="mt-5 flex flex-col gap-2 md:mt-0">
            <Link href={`/sikayet-yaz?firma=${f.id}`} className="btn-primary">Bu firma hakkında şikayet yaz</Link>
            <Link href="/dilekce" className="btn-outline">Hakkınızı arayın — dilekçeniz 2 dakikada hazır</Link>
            {!f.claimed && <Link href={`/firma/${f.slug}/sahiplen`} className="btn-outline">Bu firma sizin mi? Sahiplenin</Link>}
          </div>
        </div>
      </div>
      <div className="mt-4"><ShareButtons url={canonical} text={`${f.name} şikayetleri`} label="Firma sayfasını paylaş" /></div>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Firma şikâyet istatistikleri">
        <div className="card p-4"><p className="text-xs text-slate-500">Toplam şikâyet</p><p className="mt-1 text-2xl font-extrabold">{total}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Çözülen şikâyet</p><p className="mt-1 text-2xl font-extrabold">{resolved}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Çözüm oranı</p><p className="mt-1 text-2xl font-extrabold">%{resolutionRate}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Son şikâyet tarihi</p><p className="mt-1 text-sm font-bold">{latest ? new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(latest.approvedAt ?? latest.createdAt) : "Henüz yok"}</p></div>
      </section>

      <FirmScorecard s={score} name={f.name} />
      {categoryGroups.length > 0 && <section className="mt-8"><h2 className="mb-3 text-lg font-bold">Kategori dağılımı</h2><div className="flex flex-wrap gap-2">{categoryGroups.map((g) => <span key={g.categoryId} className="rounded-full bg-slate-100 px-3 py-2 text-sm text-slate-700">{categoryNames.get(g.categoryId) ?? "Diğer"} · {g._count._all}</span>)}</div></section>}

      <div className="mb-4 mt-8 flex items-end justify-between gap-3"><h2 className="text-xl font-bold">{f.name} hakkında şikâyetler</h2><span className="text-sm text-slate-500">{total} kayıt</span></div>
      <div className="grid gap-4 md:grid-cols-2">
        {complaints.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />)}
      </div>
      {!complaints.length && <p className="card p-6 text-center text-slate-500">Henüz yayında şikâyet yok.</p>}
      {pageCount > 1 && <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Şikâyet sayfaları">
        {currentPage > 1 && <Link className="btn-outline" href={`?page=${currentPage - 1}`}>Önceki</Link>}
        <span className="px-3 text-sm text-slate-600">Sayfa {currentPage} / {pageCount}</span>
        {currentPage < pageCount && <Link className="btn-outline" href={`?page=${currentPage + 1}`}>Sonraki</Link>}
      </nav>}
    </div>
  );
}
