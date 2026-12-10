import Link from "next/link";
import { rankings, scoreInputs, RANK_MIN_COMPLAINTS, RANK_MIN_RATINGS, type CompanyAgg } from "@/lib/rawdb";
import { computeScorecard, SCORE_MIN_COMPLAINTS, type Grade, type Scorecard } from "@/lib/scorecard";
import { GradeChip, Stars } from "@/components/FirmScorecard";
import CompanyAvatar from "@/components/CompanyAvatar";
import EmptyState from "@/components/EmptyState";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "En Çok Şikayet Edilen Firmalar ve Firma Sıralamaları",
  description: "En çok şikayet edilen firmalar, en yüksek cevaplama oranına sahip firmalar ve en yüksek müşteri memnuniyeti: gerçek şikayet verilerine göre sıralama.",
};

type Item = Pick<CompanyAgg, "id" | "name" | "slug" | "claimed" | "logoKey">;
function Board<T extends Item>({ id, title, subtitle, items, value, emptyNote, grades }: { id: string; title: string; subtitle: string; items: T[]; value: (c: T) => { big: string; small: string; pct?: number; extra?: React.ReactNode }; emptyNote: string; grades: Map<string, Grade> }) {
  return (
    <section aria-labelledby={id} className="card min-w-0 p-5" data-testid={`rank-${id}`}>
      <h2 id={id} className="text-lg font-extrabold">{title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      {items.length ? (
        <ol className="mt-4 space-y-1.5">
          {items.map((c, i) => {
            const v = value(c);
            return (
              <li key={c.id}>
                <Link href={`/firma/${c.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-amber-300 text-amber-950" : i === 1 ? "bg-slate-300 text-slate-800" : i === 2 ? "bg-orange-300 text-orange-950" : "bg-slate-100 text-slate-500"}`}>{i + 1}</span>
                  <CompanyAvatar name={c.name} logoKey={c.logoKey} className="h-9 w-9 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold"><span className="min-w-0 truncate">{c.name}</span> {c.claimed && <span className="text-brand-600" title="Onaylı firma hesabı">✔</span>}{grades.get(c.id) && <GradeChip grade={grades.get(c.id)!} className="h-5 w-5 text-[11px] rounded-md" />}</span>
                    {v.extra}
                    {v.pct != null && <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.max(3, v.pct)}%` }} /></span>}
                  </span>
                  <span className="text-right"><b className="block text-sm">{v.big}</b><span className="block text-[11px] text-slate-400">{v.small}</span></span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{emptyNote}</p>
      )}
    </section>
  );
}

export default async function Rankings() {
  const [r, si] = await Promise.all([rankings(10), scoreInputs(SCORE_MIN_COMPLAINTS)]);
  const cards = new Map<string, Scorecard>([...si].map(([k, v]) => [k, computeScorecard(v)]));
  const grades = new Map([...cards].filter(([, c]) => c.grade).map(([k, c]) => [k, c.grade!]));
  // Karne sıralaması: rankings sonuçlarındaki firma bilgileriyle eşleşen ya da ayrıca çekilen firmalar
  const known = new Map<string, Item>([...r.mostComplained, ...r.bestResponse, ...r.bestSatisfaction, ...r.mostMeToo].map((c) => [c.id, c]));
  const best = [...cards].filter(([, c]) => c.score != null).sort((a, b) => b[1].score! - a[1].score! || b[1].total - a[1].total).slice(0, 10);
  const missing = best.map(([id]) => id).filter((id) => !known.has(id));
  if (missing.length) for (const co of await db.company.findMany({ where: { id: { in: missing } }, select: { id: true, name: true, slug: true, claimed: true, logoKey: true } })) known.set(co.id, co);
  const bestCards = best.filter(([id]) => known.has(id)).map(([id, s]) => ({ ...known.get(id)!, s }));
  const publicMeTooComplaints = r.mostMeTooComplaints.filter((c) => !c.id.startsWith("sample-") && !c.companySlug.startsWith("ornek-demo-"));
  const none = !r.mostComplained.length;
  const maxTotal = Math.max(1, ...r.mostComplained.map((c) => c.total));
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">🏆 Firma Sıralamaları</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-500">Yalnızca yayınlanmış gerçek şikayetlere göre hesaplanır; sıralamalar şikayet geldikçe kendiliğinden güncellenir. <Link href="/haftalik" className="font-semibold text-brand-700">Haftalık en çok şikayet edilenler →</Link></p>
      {none ? (
        <div className="mt-6">
          <EmptyState icon="🏆" title="Sıralamalar için henüz yeterli veri yok" secondary={{ href: "/firmalar", label: "Firmalara göz at" }}>
            Şikayetler yayınlandıkça en çok şikayet edilen, en hızlı cevap veren ve en memnun bırakan firmalar burada listelenir.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
          <Board
            id="karne" title="En iyi firma karnesi" subtitle={`Cevaplama, çözüm, hız ve memnuniyete göre (en az ${SCORE_MIN_COMPLAINTS} şikayet)`} items={bestCards} grades={grades}
            value={(c) => ({ big: `${c.s.score}/100`, small: `${c.s.total} şikayet`, extra: <Stars value={c.s.stars!} className="mt-0.5 text-sm" /> })}
            emptyNote={`En az ${SCORE_MIN_COMPLAINTS} yayındaki şikayeti olan firma çıktığında karne notları burada görünür.`}
          />
          <Board
            id="en-cok-sikayet" title="En çok şikayet edilen" subtitle="Yayındaki şikayet sayısına göre" items={r.mostComplained} grades={grades}
            value={(c) => ({ big: String(c.total), small: "şikayet", pct: (c.total / maxTotal) * 100 })} emptyNote="Henüz şikayet yok."
          />
          <Board
            id="cevaplama" title="En yüksek cevaplama oranı" subtitle={`En az ${RANK_MIN_COMPLAINTS} şikayeti olan firmalar`} items={r.bestResponse} grades={grades}
            value={(c) => ({ big: `%${Math.round((c.answered / c.total) * 100)}`, small: `${c.answered}/${c.total} cevaplandı`, pct: (c.answered / c.total) * 100 })}
            emptyNote={`En az ${RANK_MIN_COMPLAINTS} şikayeti olan firma çıktığında burada görünür.`}
          />
          <Board
            id="memnuniyet" title="En yüksek memnuniyet" subtitle={`Şikayetçilerin firma cevabına verdiği puan (en az ${RANK_MIN_RATINGS} puan)`} items={r.bestSatisfaction} grades={grades}
            value={(c) => ({ big: `★ ${(c.avgRating ?? 0).toFixed(1)}`, small: `${c.rated} puan`, pct: ((c.avgRating ?? 0) / 5) * 100 })}
            emptyNote={`Firmalar çözüm sonrası en az ${RANK_MIN_RATINGS} puan aldığında burada görünür.`}
          />
          <Board
            id="banada" title="En çok “Bana da oldu”" subtitle="Şikayetlerine en çok “Bana da oldu” denilen firmalar" items={r.mostMeToo} grades={grades}
            value={(c) => ({ big: String(c.meToo), small: "kez · " + c.total + " şikayet", pct: (c.meToo / Math.max(1, ...r.mostMeToo.map((x) => x.meToo))) * 100 })}
            emptyNote="Henüz “Bana da oldu” oyu yok."
          />
        </div>
      )}
      {publicMeTooComplaints.length > 0 && (
        <section className="card mt-6 p-5" data-testid="rank-metoo-complaints">
          <h2 className="text-lg font-extrabold">En çok “Bana da oldu” alan şikayetler</h2>
          <p className="mt-0.5 text-xs text-slate-500">Yalnızca sayı görünür; kimlerin oy verdiği gizli tutulur.</p>
          <ol className="mt-4 space-y-1.5">
            {publicMeTooComplaints.map((c, i) => (
              <li key={c.id}>
                <Link href={`/sikayet/${c.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-extrabold text-amber-950">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{c.title}</span>
                    <span className="text-xs text-slate-500">{c.company}</span>
                  </span>
                  <span className="shrink-0 text-sm font-extrabold text-amber-800">🙋 {c.meTooCount}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
