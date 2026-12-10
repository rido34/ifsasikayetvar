import Link from "next/link";
import { notFound } from "next/navigation";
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
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = await db.company.findUnique({ where: { slug: (await params).slug } });
  if (!f) return { title: "Firma bulunamadı", robots: { index: false, follow: false } };
  const n = await db.complaint.count({ where: { companyId: f.id, status: "APPROVED", isSample: false } });
  const title = `${f.name} Şikayetleri ve Müşteri Yorumları`;
  const description = f.description
    ? excerpt(`${f.name} şikayetleri: ${f.description}`, 155)
    : `${f.name} hakkında ${n ? `${n} firma şikayeti` : "müşteri şikayetleri"}, firmanın cevapları, cevaplama oranı ve çözülen şikayetler ${SITE_NAME}'da.`;
  const ogImage = f.logoKey ? `/api/logo/${f.logoKey}` : "/og-image.jpg";
  return {
    title,
    ...((f.slug.startsWith("ornek-demo-") || n === 0) ? { robots: { index: false, follow: true } } : {}),
    description,
    alternates: pageAlternates(`/firma/${f.slug}`),
    openGraph: { type: "website", siteName: SITE_NAME, locale: "tr_TR", title, description, url: `/firma/${f.slug}`, images: [{ url: ogImage, alt: f.logoKey ? `${f.name} logosu` : SITE_NAME }] },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await db.company.findUnique({ where: { slug } });
  if (!f) notFound();
  const [scoreIn, complaints] = await Promise.all([
    companyScoreInput(f.id),
    db.complaint.findMany({ where: { companyId: f.id, status: "APPROVED", isSample: false }, orderBy: { approvedAt: "desc" }, include: cardInclude }),
  ]);
  const { user, mine } = await meTooViewer(complaints.map((c) => c.id));
  const score = computeScorecard(scoreIn);
  const tier = activeTier(f);
  const premium = tier !== null;
  const highlighted = tierRank(tier) >= 2; // Profesyonel+: vurgulu firma sayfası
  const cover = premium && f.coverKey ? f.coverKey : null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Firmalar", item: `${appUrl()}/firmalar` },
            { "@type": "ListItem", position: 2, name: f.name, item: `${appUrl()}/firma/${f.slug}` },
          ],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: f.name,
          url: `${appUrl()}/firma/${f.slug}`,
          ...(f.website && { sameAs: [f.website] }),
          ...(f.logoKey && { logo: `${appUrl()}/api/logo/${f.logoKey}` }),
          ...(f.description && { description: f.description }),
        }}
      />
      <div className={`card overflow-hidden ${highlighted ? "ring-2 ring-violet-200" : ""}`} data-testid="firm-header">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/kapak/${cover}`} alt={`${f.name} kapak görseli`} className="aspect-[3/1] w-full object-cover" data-testid="firm-cover" />
        )}
      <div className={`p-6 md:flex md:gap-6 md:p-8 ${cover ? "pt-0 md:items-start md:pt-0" : "md:items-center"}`}>
        <CompanyAvatar name={f.name} logoKey={f.logoKey} className={`h-20 w-20 rounded-2xl text-3xl ${cover ? "relative z-10 -mt-10 ring-4 ring-white md:-mt-10" : ""}`} tone="bg-brand-50 text-brand-700" />
        <div className="mt-4 flex-1 md:mt-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold md:text-3xl">{f.name}{tier && <PremiumFirmBadge tier={tier} />}</h1>
          {f.claimed ? (
            <p className="mt-1 text-sm font-semibold text-brand-700">✔ Onaylı firma hesabı: şikayetlere resmi olarak cevap veriyor</p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Bu firma sayfası henüz sahiplenilmedi.</p>
          )}
          {f.description && <p className="mt-2 text-sm text-slate-600">{f.description}</p>}
          {f.website && <a href={f.website} rel="nofollow noopener" target="_blank" className="mt-1 inline-block text-sm text-brand-700">{f.website}</a>}
        </div>
        <div className="mt-5 flex flex-col gap-2 md:mt-0">
          <Link href={`/sikayet-yaz?firma=${f.id}`} className="btn-primary">Bu firmayı şikayet et</Link>
          {!f.claimed && <Link href={`/firma/${f.slug}/sahiplen`} className="btn-outline">Bu firma sizin mi? Sahiplenin</Link>}
          <Link href="/paketler" className="text-center text-xs font-semibold text-violet-700 hover:underline" data-testid="firm-packages-link">Firmanı yönet / Paketler →</Link>
        </div>
      </div>
      </div>
      <div className="mt-4"><ShareButtons url={`${appUrl()}/firma/${f.slug}`} text={`${f.name} şikayetleri`} label="Firma sayfasını paylaş" /></div>

      <FirmScorecard s={score} name={f.name} />

      <h2 className="mb-4 mt-8 text-xl font-bold">{f.name} şikayetleri</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {complaints.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />)}
      </div>
      {!complaints.length && <p className="text-slate-500">Henüz yayında şikayet yok.</p>}
    </div>
  );
}
