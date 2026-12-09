import Link from "next/link";
import { excerpt, timeAgo } from "@/lib/util";
import { maskName } from "@/lib/author";
import Author from "./Author";
import MeTooButton from "./MeTooButton";

type C = {
  id: string; title: string; body: string; createdAt: Date; views: number; resolved: boolean;
  company: { name: string; slug: string }; category: { name: string }; user: { id?: string; name: string; avatarKey?: string | null; avatarStyle?: string | null; verifiedUntil?: Date | string | null };
  anonymous?: boolean | null;
  _count?: { replies?: number; comments?: number };
  replies?: { id: string }[];
  userId?: string;
  meTooCount?: number;
  featuredUntil?: Date | string | null;
  promotionUntil?: Date | string | null;
  isSample?: boolean;
  guestName?: string | null;
};

export type MeTooView = { count: number; mine: boolean; isAuthor: boolean; loggedIn: boolean };

export { maskName };

export default function ComplaintCard({ c, meToo }: { c: C; meToo?: MeTooView }) {
  const answered = (c.replies?.length ?? 0) > 0;
  const featured = !!c.featuredUntil && new Date(c.featuredUntil).getTime() > Date.now();
  const promoted = !!c.promotionUntil && new Date(c.promotionUntil).getTime() > Date.now();
  const displayUser = c.isSample && c.guestName ? { ...c.user, name: c.guestName } : c.user;
  return (
    <article className={`card p-5 transition hover:shadow-md ${featured ? "border-amber-300 ring-1 ring-amber-200" : ""}`} data-featured={featured ? "1" : undefined}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <Link href={`/firma/${c.company.slug}`} className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-200">{c.company.name}</Link>
        {featured && <span className="rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-800" data-testid="featured-label">⭐ Öne çıkan</span>}
        {promoted && <span className="rounded-full bg-indigo-100 px-2.5 py-1 font-bold text-indigo-800" data-testid="promotion-label">🚀 Tanıtımda</span>}
        {c.isSample && <span className="text-[11px] font-semibold text-slate-500" data-testid="sample-content-label">ifşa şikayet var ceo için atanan şikayetler</span>}
        <span className="text-slate-400">{c.category.name}</span>
        {c.resolved ? (
          <span className="ml-auto rounded-full bg-brand-100 px-2.5 py-1 font-semibold text-brand-700">✓ Çözüldü</span>
        ) : answered ? (
          <span className="ml-auto rounded-full bg-sky-100 px-2.5 py-1 font-semibold text-sky-700">Firma Yanıtladı</span>
        ) : (
          <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">Takipte</span>
        )}
      </div>
      <Link href={`/sikayet/${c.id}`}>
        <h3 className="text-base font-bold leading-snug text-slate-900 hover:text-brand-700">{c.title}</h3>
        <p className="mt-1.5 text-sm text-slate-600">{excerpt(c.body)}</p>
        {c.isSample && <p className="mt-1 text-[10px] text-slate-400">CEO çalışması kapsamında yapay zekâ tarafından oluşturulmuş temsili içeriktir; gerçek bir tüketici deneyimi değildir.</p>}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
        <Author user={displayUser} anonymous={c.anonymous} nameClass="" />·<span>{timeAgo(c.createdAt)}</span>{c._count?.comments !== undefined && <>·<span>💬 Yorumlar</span></>}
        {!c.isSample && <span className="ml-auto">
          <MeTooButton id={c.id} initial={{ count: meToo?.count ?? c.meTooCount ?? 0, mine: !!meToo?.mine }} loggedIn={!!meToo?.loggedIn} isAuthor={!!meToo?.isAuthor} size="sm" />
        </span>}
      </div>
    </article>
  );
}
