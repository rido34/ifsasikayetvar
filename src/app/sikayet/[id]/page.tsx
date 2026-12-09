import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { formatDate, timeAgo, excerpt } from "@/lib/util";
import Attachments from "@/components/Attachments";
import { ANON_NAME, maskName } from "@/lib/author";
import Author from "@/components/Author";
import { CommentForm, CommentReportForm, ReplyForm, ReportForm, ResolveForm } from "@/components/forms/ComplaintActions";
import VoteButtons from "@/components/VoteButtons";
import MeTooButton from "@/components/MeTooButton";
import { meTooState } from "@/lib/rawdb";
import { appUrl, COMMENT_MAX, REPORT_REASONS, SITE_NAME, pageAlternates } from "@/config/site";
import ShareButtons from "@/components/ShareButtons";
import { complaintShareStatus, complaintShareText } from "@/lib/share";
import { activeTier, tierRank } from "@/lib/plans";
import { PremiumFirmBadge, PremiumGem } from "@/components/PremiumFirm";
import JsonLd from "@/components/JsonLd";
import { canInteract } from "@/lib/access";
import { turnstileSiteKey } from "@/lib/turnstile";
import { voteSummaries, voteSummary } from "@/lib/rawdb";

export const dynamic = "force-dynamic";

async function load(id: string) {
  return db.complaint.findUnique({
    where: { id },
    include: {
      attachments: { orderBy: { createdAt: "asc" } },
      company: true, category: true, user: { select: { id: true, role: true, name: true, avatarKey: true, avatarStyle: true, verifiedUntil: true } },
      replies: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, role: true, name: true, avatarKey: true, avatarStyle: true, verifiedUntil: true } }, company: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  // Yok / yayında değil: 404 başlığı + arama motorlarına kapalı
  if (!c || c.status !== "APPROVED") return { title: "Şikayet bulunamadı", robots: { index: false, follow: false } };
  if (c.isSample) return { title: "Örnek içerik · Kurgu", robots: { index: false, follow: false } };
  const st = complaintShareStatus(c.resolved, c.replies.some((r) => r.isCompany));
  const title = `${c.title} | ${c.company.name} Şikayeti`;
  const description = excerpt(`${st.label} · ${c.company.name} şikayeti: ${c.body}`, 155);
  // Paylaşım görseli: başlık + firma + durumu gösteren otomatik kart (şikayetçi adı yok; anonim şikayetler güvenli).
  // Çocuk openGraph üst olanı tamamen değiştirdiği için tüm alanlar yazılır.
  const v = `${c.updatedAt.getTime()}-${st.key}`;
  const image = { url: `/api/og/sikayet/${c.id}?v=${v}`, width: 1200, height: 630, alt: `${c.company.name} şikayeti: ${c.title} (${st.label})`, type: "image/png" };
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: pageAlternates(`/sikayet/${c.id}`),
    openGraph: { type: "article", siteName: SITE_NAME, locale: "tr_TR", title: `${c.title} (${st.label})`, description, url: `/sikayet/${c.id}`, images: [image], publishedTime: (c.approvedAt ?? c.createdAt).toISOString(), section: c.category?.name, tags: [c.company.name] },
    twitter: { card: "summary_large_image", title: `${c.title} (${st.label})`, description, images: [image.url] },
  };
}

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, user] = await Promise.all([load(id), currentUser()]);
  if (!c) notFound();
  const isOwner = user?.id === c.userId;
  const authorUser = c.isSample && c.guestName ? { ...c.user, name: c.guestName, id: undefined, avatarKey: "demo-" + ((Number(String(c.id).replace(/[^0-9]/g, "")) % 8) + 1) + ".svg" } : c.user;
  const isAdmin = user?.role === "ADMIN";
  if (c.status !== "APPROVED" && !isOwner && !isAdmin) notFound();
  if (c.status === "APPROVED") await db.complaint.update({ where: { id }, data: { views: { increment: 1 } } });
  const isCompanyRep = !!user?.companyId && user.companyId === c.companyId;
  const firmTier = activeTier(c.company);
  const premiumFirm = tierRank(firmTier) >= 2; // Profesyonel+: vurgulu resmi cevap, şablonlar
  const templates = isCompanyRep && premiumFirm ? await db.replyTemplate.findMany({ where: { companyId: c.companyId }, orderBy: { title: "asc" }, select: { id: true, title: true, body: true } }) : [];
  const hasCompanyReply = c.replies.some((r) => r.isCompany);
  const approved = c.status === "APPROVED";
  // Yorumlar: herkese yayındakiler + giriş yapan kullanıcının KENDİ onay bekleyen yorumları.
  const comments = approved
    ? await db.comment.findMany({
        where: { complaintId: id, OR: [{ status: "APPROVED" }, ...(user ? [{ userId: user.id, status: "PENDING" }] : [])] },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, role: true, name: true, avatarKey: true, avatarStyle: true, verifiedUntil: true } } },
      })
    : [];
  const [cVotes, mVotes, meToo] = approved
    ? await Promise.all([voteSummary("COMPLAINT", id, user?.id), voteSummaries("COMMENT", comments.filter((m) => m.status === "APPROVED").map((m) => m.id), user?.id), meTooState(id, user?.id)])
    : [null, {} as Awaited<ReturnType<typeof voteSummaries>>, null];
  const mayInteract = !!user && canInteract(user);

  const base = appUrl();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {approved && !c.isSample && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "DiscussionForumPosting",
            "@id": `${base}/sikayet/${c.id}#post`,
            url: `${base}/sikayet/${c.id}`,
            headline: c.title.slice(0, 110),
            text: c.body.slice(0, 2000),
            inLanguage: "tr-TR",
            datePublished: new Date(c.approvedAt ?? c.createdAt).toISOString(),
            dateModified: new Date(c.resolvedAt ?? c.approvedAt ?? c.createdAt).toISOString(),
            author: c.anonymous ? { "@type": "Person", name: ANON_NAME } : { "@type": "Person", name: maskName(c.user.name) },
            about: { "@type": "Organization", name: c.company.name, url: `${base}/firma/${c.company.slug}` },
            articleSection: c.category.name,
            ...(c.attachments.find((a) => a.kind === "PHOTO") && { image: `${base}/api/uploads/${c.attachments.find((a) => a.kind === "PHOTO")!.name}` }),
            interactionStatistic: [
              { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: c.replies.length + comments.filter((m) => m.status === "APPROVED").length },
              { "@type": "InteractionCounter", interactionType: "https://schema.org/ViewAction", userInteractionCount: c.views },
            ],
            isPartOf: { "@type": "WebSite", name: SITE_NAME, url: base },
          }}
        />
      )}
      {approved && !c.isSample && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Şikayetler", item: `${base}/sikayetler` },
              { "@type": "ListItem", position: 2, name: c.category.name, item: `${base}/sikayetler?kategori=${c.category.slug}` },
              { "@type": "ListItem", position: 3, name: c.company.name, item: `${base}/firma/${c.company.slug}` },
              { "@type": "ListItem", position: 4, name: c.title, item: `${base}/sikayet/${c.id}` },
            ],
          }}
        />
      )}
      {c.status !== "APPROVED" && (
        <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Bu şikayet henüz yayında değil (durum: <b>{c.status === "PENDING" ? "Onay bekliyor" : c.status === "REJECTED" ? "Reddedildi" : "Kaldırıldı"}</b>). Yalnızca siz ve yöneticiler görebilir.
          {c.rejectReason && <> Sebep: {c.rejectReason}</>}
        </div>
      )}
      <nav className="mb-4 text-sm text-slate-500">
        <Link href="/sikayetler">Şikayetler</Link> / <Link href={`/sikayetler?kategori=${c.category.slug}`}>{c.category.name}</Link> / <Link href={`/firma/${c.company.slug}`}>{c.company.name}</Link>
      </nav>

      <article className="card p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link href={`/firma/${c.company.slug}`} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold">{c.company.name}</Link>
          {firmTier && <PremiumFirmBadge small tier={firmTier} />}
          {c.isSample && <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-900">Örnek içerik · Kurgu</span>}
          {c.resolved && <span className="rounded-full bg-brand-100 px-3 py-1 font-bold text-brand-700">✓ Çözüldü</span>}
          {c.promotionUntil && c.promotionUntil > new Date() && <span className="rounded-full bg-indigo-100 px-3 py-1 font-bold text-indigo-800">🚀 Tanıtımda</span>}
          {!c.resolved && hasCompanyReply && <span className="rounded-full bg-sky-100 px-3 py-1 font-bold text-sky-700">Firma Yanıtladı</span>}
          {!c.resolved && !hasCompanyReply && <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700">Takipte</span>}
        </div>
        <h1 className="mt-4 text-2xl font-extrabold leading-tight md:text-3xl">{c.title}</h1>
        {c.isSample && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-950">Bu sayfa, platformun işleyişini göstermek için hazırlanmış tamamen kurgusal bir örnektir. Gerçek bir tüketici deneyimi veya gerçek firma bildirimi değildir.</p>}
        {c.promotionUntil && c.promotionUntil > new Date() && <p className="mt-2 text-xs text-indigo-700">Tanıtım hedefi: 10.000–20.000 görüntülenme. Bu bir erişim hedefidir; görüntülenme sayacı gerçek ziyaretlerle güncellenir.</p>}
        <div className="mt-2 flex flex-wrap gap-x-3 text-sm text-slate-400">
          <Author user={authorUser} anonymous={c.anonymous} size="h-7 w-7" nameClass="font-semibold text-slate-600" />
          <span title={formatDate(c.createdAt)}>{timeAgo(c.createdAt)}</span>
          <span>👁 {c.views + (c.status === "APPROVED" ? 1 : 0)} görüntülenme</span>
        </div>
        <div className="mt-6 whitespace-pre-line leading-relaxed text-slate-800">{c.body}</div>
        <Attachments items={c.attachments} />
        {c.piiMasked && <p className="mt-4 text-xs text-slate-400">🔒 Kişisel veriler otomatik olarak gizlenmiştir.</p>}
        {c.resolved && c.rating && (
          <div className="mt-6 rounded-xl bg-brand-50 p-4 text-sm">
            <b>Şikayetçi bu sorunu çözüldü olarak işaretledi.</b> Firma cevabına verdiği puan:{" "}
            <span className="text-amber-500">{"★".repeat(c.rating)}</span><span className="text-slate-300">{"★".repeat(5 - c.rating)}</span>
          </div>
        )}
        {approved && meToo && <div className="mt-6 flex flex-wrap items-center gap-3"><MeTooButton id={c.id} initial={meToo} loggedIn={mayInteract} isAuthor={isOwner} /><span className="text-xs text-slate-400">Kimlerin oy verdiği gizli tutulur, yalnızca sayı görünür.</span></div>}
        {cVotes && <div className="mt-3"><VoteButtons type="COMPLAINT" id={c.id} initial={cVotes} loggedIn={mayInteract} /></div>}
        {approved && <div className="mt-6"><ShareButtons url={`${appUrl()}/sikayet/${c.id}`} text={complaintShareText(c.title, c.company.name, complaintShareStatus(c.resolved, c.replies.some((r) => r.isCompany)).label)} title={c.title} label="Şikayeti paylaş" /></div>}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-3 border-t border-slate-100 pt-4">
          <ReportForm complaintId={c.id} reasons={REPORT_REASONS} />
          {approved && <Link href={`/dikkat/bildir?sikayet=${c.id}`} className="text-sm text-rose-600 hover:text-rose-800" data-testid="scam-from-complaint">⚠️ Numara/IBAN’ı Dikkat listesine bildir</Link>}
          <Link href={`/icerik-kaldirma?link=${encodeURIComponent(`${appUrl()}/sikayet/${c.id}`)}`} className="text-sm text-slate-500 hover:text-slate-900">⚖️ İçerik kaldırma talebi</Link>
        </div>
      </article>

      <section className="mt-8">
        <h2 className="mb-4 text-lg font-bold">Cevaplar ({c.replies.length})</h2>
        <div className="space-y-4">
          {c.replies.map((r) => (
            <div key={r.id} className={`card p-5 ${r.isCompany ? (premiumFirm ? "border-2 border-violet-300 bg-violet-50/40 shadow-md" : "border-l-4 border-l-brand-500") : ""}`} data-testid={r.isCompany ? (premiumFirm ? "reply-premium" : "reply-company") : "reply-user"}>
              {r.isCompany && premiumFirm && <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-violet-700"><PremiumGem className="h-3.5 w-3.5" /> Resmi firma cevabı</div>}
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                {r.isCompany ? (
                  <><span className="font-bold">{r.company?.name}</span><span className="rounded bg-brand-100 px-1.5 py-0.5 text-xs font-semibold text-brand-700">Firma Yetkilisi ✔</span>{firmTier && <PremiumFirmBadge small tier={firmTier} />}</>
                ) : (
                  <Author user={r.user} anonymous={c.anonymous && r.userId === c.userId} size="h-7 w-7" nameClass="font-bold" suffix={<span className="font-normal text-slate-400">(şikayetçi)</span>} />
                )}
                <span className="ml-auto text-xs text-slate-400" title={formatDate(r.createdAt)}>{timeAgo(r.createdAt)}</span>
              </div>
              <p className="whitespace-pre-line text-slate-700">{r.body}</p>
            </div>
          ))}
          {!c.replies.length && <p className="text-sm text-slate-500">Firma henüz cevap vermedi.</p>}
        </div>
      </section>

      {approved && !c.isSample && (
        <section id="yorumlar" className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Yorumlar ({comments.filter((m) => m.status === "APPROVED").length})</h2>
          <div className="space-y-3">
            {comments.map((m) => (
              <div key={m.id} className="card p-4" data-testid="comment">
                <div className="mb-1 flex items-center gap-2 text-sm">
                  <Author user={m.user} anonymous={m.anonymous || (c.anonymous && m.userId === c.userId)} size="h-7 w-7" nameClass="font-bold" />
                  {m.status === "PENDING" && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800" data-testid="comment-pending">onay bekliyor</span>}
                  <span className="ml-auto text-xs text-slate-400" title={formatDate(m.createdAt)}>{timeAgo(m.createdAt)}</span>
                </div>
                <p className="whitespace-pre-line break-words text-slate-700">{m.body}</p>
                {m.status === "APPROVED" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <VoteButtons type="COMMENT" id={m.id} initial={mVotes[m.id]} loggedIn={mayInteract} size="sm" />
                    <CommentReportForm commentId={m.id} reasons={REPORT_REASONS} />
                  </div>
                )}
              </div>
            ))}
            {!comments.length && <p className="text-sm text-slate-500">Henüz yorum yok.</p>}
          </div>
          <div className="mt-4">
            {!user ? (
              <p className="text-sm text-slate-500"><Link href={`/giris?next=/sikayet/${c.id}`} className="font-semibold text-brand-700">Giriş yapın</Link> ve yorum yazın.</p>
            ) : !mayInteract ? (
              <p className="text-sm text-slate-500">Yorum yazmak için önce <Link href="/dogrula-bekleniyor" className="font-semibold text-brand-700">e-posta adresinizi doğrulayın</Link>.</p>
            ) : (
              <CommentForm complaintId={c.id} siteKey={turnstileSiteKey()} max={COMMENT_MAX} defaultAnonymous={!!user?.anonymousDefault || !!(c.anonymous && user?.id === c.userId)} />
            )}
          </div>
        </section>
      )}

      {c.status === "APPROVED" && (
        <section className="mt-6 space-y-4">
          {isOwner && !c.resolved && <ResolveForm complaintId={c.id} />}
          {(isOwner || isCompanyRep) && <ReplyForm complaintId={c.id} asCompany={isCompanyRep} companyName={c.company.name} templates={templates} />}
          {!user && (
            <p className="text-sm text-slate-500">
              <Link href={`/giris?next=/sikayet/${c.id}`} className="font-semibold text-brand-700">Giriş yapın</Link>. Firma yetkilisiyseniz{" "}
              <Link href={`/firma/${c.company.slug}/sahiplen`} className="font-semibold text-brand-700">firma sayfanızı sahiplenip</Link> cevap verebilirsiniz.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
