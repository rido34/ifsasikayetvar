import Link from "next/link";
import { db } from "@/lib/db";
import { cardInclude } from "@/lib/queries";
import { meTooViewer } from "@/lib/metoo-query";
import ComplaintCard from "@/components/ComplaintCard";

export const dynamic = "force-dynamic";

export default async function ConsumerAgenda() {
  const [resolved, rising] = await Promise.all([
    db.complaint.findMany({
      where: { status: "APPROVED", resolved: true },
      orderBy: [{ resolvedAt: "desc" }, { updatedAt: "desc" }],
      take: 3,
      include: cardInclude,
    }),
    db.complaint.findMany({
      where: { status: "APPROVED", resolved: false },
      orderBy: [{ meTooCount: "desc" }, { createdAt: "desc" }],
      take: 3,
      include: cardInclude,
    }),
  ]);
  const all = [...resolved, ...rising];
  const { user, mine } = await meTooViewer(all.map((c) => c.id));
  const props = (c: (typeof all)[number]) => ({
    count: c.meTooCount,
    mine: mine.has(c.id),
    isAuthor: user?.id === c.userId,
    loggedIn: !!user,
  });
  if (!all.length) return null;
  return (
    <section className="mx-auto mt-8 max-w-6xl px-4" aria-labelledby="consumer-agenda" data-testid="consumer-agenda">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Topluluk nabzı</p><h2 id="consumer-agenda" className="mt-1 text-2xl font-black">Günün tüketici gündemi</h2><p className="mt-1 text-sm text-slate-500">Gerçek kullanıcı bildirimleri: öne çıkan sorunlar ve çözüme kavuşanlar.</p></div>
        <Link href="/sikayetler" className="text-sm font-bold text-indigo-700 hover:underline">Tüm şikayetler →</Link>
      </div>
      {resolved.length > 0 && (
        <div className="mb-6">
          <div className="mb-3 flex items-center gap-2"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">✓ Çözüme kavuşanlar</span><span className="text-xs text-slate-500">Kullanıcı tarafından çözülmüş olarak işaretlenen kayıtlar</span></div>
          <div className="grid gap-4 md:grid-cols-3">{resolved.map((c) => <ComplaintCard key={c.id} c={c} meToo={props(c)} />)}</div>
        </div>
      )}
      {rising.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2"><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">🔥 Toplulukta öne çıkanlar</span><span className="text-xs text-slate-500">“Bana da oldu” desteğine göre</span></div>
          <div className="grid gap-4 md:grid-cols-3">{rising.map((c) => <ComplaintCard key={c.id} c={c} meToo={props(c)} />)}</div>
        </div>
      )}
    </section>
  );
}
