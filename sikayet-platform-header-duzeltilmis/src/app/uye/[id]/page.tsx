import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { cardInclude } from "@/lib/queries";
import ComplaintCard from "@/components/ComplaintCard";
import { meTooViewer } from "@/lib/metoo-query";
import Avatar from "@/components/Avatar";
import BlueTick, { VerifiedBadge } from "@/components/BlueTick";
import { isVerified } from "@/lib/verified";
import { ProfileCover, RingWrap, Showcase } from "@/components/ProfileExtras";
import { parseShowcase } from "@/lib/badges";
import { badgeStats } from "@/lib/verified-server";
import { isAvatarStyle, maskName } from "@/lib/author";
import ShareButtons from "@/components/ShareButtons";
import { appUrl, SITE_NAME } from "@/config/site";

export const dynamic = "force-dynamic";
// Herkese açık üye profili: arama motorlarına kapalı. Anonim paylaşımlar burada ASLA listelenmez.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const u = await db.user.findUnique({ where: { id: (await params).id }, select: { name: true, role: true } });
  if (!u || u.role === "ADMIN") return { title: "Üye bulunamadı", robots: { index: false, follow: false } };
  const title = `${maskName(u.name)} - Üye Profili`;
  const description = `${maskName(u.name)} adlı üyenin ${SITE_NAME} profili ve herkese açık şikayetleri.`;
  return { title, description, robots: { index: false, follow: false }, openGraph: { type: "profile", siteName: SITE_NAME, locale: "tr_TR", title, description, url: `/uye/${(await params).id}`, images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: SITE_NAME }] }, twitter: { card: "summary_large_image", title, description, images: ["/og-image.jpg"] } };
}

export default async function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, select: { id: true, name: true, bio: true, avatarKey: true, avatarStyle: true, createdAt: true, role: true, verifiedUntil: true, coverKey: true, ringColor: true, showcase: true } });
  if (!u || u.role === "ADMIN") notFound();
  const complaints = await db.complaint.findMany({
    where: { userId: id, status: "APPROVED", OR: [{ anonymous: null }, { anonymous: false }] },
    orderBy: { approvedAt: "desc" },
    take: 20,
    include: cardInclude,
  });
  const { user, mine } = await meTooViewer(complaints.map((c) => c.id));
  const since = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(u.createdAt);
  const verified = isVerified(u.verifiedUntil);
  // Özel profil (kapak, halka, vitrin) yalnızca aktif mavi tikte görünür; süre bitince kendiliğinden kapanır.
  const showcase = verified && u.showcase ? parseShowcase(u.showcase, await badgeStats(u.id, u.createdAt, u.verifiedUntil)) : [];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <section className="card overflow-hidden" data-testid="public-profile">
        {verified && u.coverKey && <ProfileCover coverKey={u.coverKey} />}
        <div className={`flex flex-wrap gap-5 p-6 ${verified && u.coverKey ? "items-end pt-0" : "items-center"}`}>
        <span className={verified && u.coverKey ? "-mt-10" : ""}><RingWrap color={verified ? u.ringColor : null}><Avatar avatarKey={u.avatarKey} style={isAvatarStyle(u.avatarStyle) ? u.avatarStyle : "notr"} className="h-20 w-20" label="" /></RingWrap></span>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-1.5 text-xl font-extrabold">{maskName(u.name)}{isVerified(u.verifiedUntil) && <BlueTick className="h-5 w-5" />}</h1>
          {verified && <p className="mt-1"><VerifiedBadge /></p>}
          <Showcase badges={showcase} />
          <p className="text-sm text-slate-500">{since} tarihinden beri üye · {complaints.length} yayınlanmış şikayet</p>
        </div>
        <div className="w-full" data-testid="profile-share"><ShareButtons url={`${appUrl()}/uye/${u.id}`} text={`${maskName(u.name)} - ${SITE_NAME} profili`} label="Profili paylaş" /></div>
        {u.bio && <p className="w-full whitespace-pre-line break-words text-sm leading-relaxed text-slate-700" data-testid="profile-bio">{u.bio}</p>}
        </div>
      </section>
      <h2 className="mb-3 mt-8 text-lg font-bold">Şikayetleri</h2>
      <div className="grid gap-4">
        {complaints.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />)}
        {!complaints.length && <p className="card p-6 text-sm text-slate-500">Henüz herkese açık şikayeti yok.</p>}
      </div>
    </div>
  );
}
