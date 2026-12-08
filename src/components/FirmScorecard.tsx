import { GRADE_LABEL, GRADE_STYLE, SCORE_MIN_COMPLAINTS, SCORE_MIN_RATINGS, formatHours, type Grade, type Scorecard } from "@/lib/scorecard";

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex ${className}`} aria-label={`5 üzerinden ${String(value).replace(".", ",")} yıldız`} role="img">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = value >= i ? 100 : value >= i - 0.5 ? 50 : 0;
        return (
          <span key={i} className="relative inline-block" aria-hidden>
            <span className="text-slate-200">★</span>
            <span className="absolute inset-0 overflow-hidden text-amber-400" style={{ width: `${fill}%` }}>★</span>
          </span>
        );
      })}
    </span>
  );
}

export function GradeChip({ grade, className = "h-7 w-7 text-sm" }: { grade: Grade; className?: string }) {
  return <span className={`inline-grid shrink-0 place-items-center rounded-lg font-black ${GRADE_STYLE[grade]} ${className}`} title={`Firma karnesi: ${grade} (${GRADE_LABEL[grade]})`} data-testid="grade-chip">{grade}</span>;
}

/** Firma sayfasındaki karne kartı */
export default function FirmScorecard({ s, name }: { s: Scorecard; name: string }) {
  const metrics: { k: string; v: string; sub: string; id: string }[] = [
    { id: "total", k: "Toplam şikayet", v: String(s.total), sub: "yayında" },
    { id: "response", k: "Cevaplama oranı", v: s.total ? `%${s.responseRate}` : "-", sub: `${s.answered}/${s.total} şikayete cevap` },
    { id: "speed", k: "Ort. ilk cevap süresi", v: s.avgFirstResponseHours == null ? "-" : formatHours(s.avgFirstResponseHours), sub: s.answered ? "yayından ilk firma cevabına" : "henüz cevap yok" },
    { id: "resolution", k: "Çözüm oranı", v: s.total ? `%${s.resolutionRate}` : "-", sub: `${s.resolved} şikayet çözüldü` },
  ];
  if (s.showSatisfaction) metrics.push({ id: "satisfaction", k: "Memnuniyet", v: `${s.avgRating!.toFixed(1).replace(".", ",")} / 5`, sub: `${s.rated} puan` });
  return (
    <section className="card mt-6 overflow-hidden" data-testid="scorecard" aria-labelledby="karne">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-5">
        {s.grade ? (
          <>
            <GradeChip grade={s.grade} className="h-16 w-16 rounded-2xl text-4xl" />
            <div>
              <h2 id="karne" className="text-lg font-extrabold">{name} firma karnesi: <span data-testid="scorecard-grade">{s.grade}</span> <span className="text-base font-bold text-slate-500">({GRADE_LABEL[s.grade]})</span></h2>
              <div className="mt-0.5 flex items-center gap-2 text-sm text-slate-600"><Stars value={s.stars!} className="text-xl" /> <span><b>{s.score}</b>/100 puan</span></div>
            </div>
          </>
        ) : (
          <>
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-2xl text-slate-400" aria-hidden>?</span>
            <div>
              <h2 id="karne" className="text-lg font-extrabold">Firma karnesi</h2>
              <p className="text-sm font-semibold text-slate-600" data-testid="scorecard-insufficient">Yeterli veri yok</p>
              <p className="text-xs text-slate-500">Not, en az {SCORE_MIN_COMPLAINTS} yayındaki şikayetle hesaplanır (şu an {s.total}).</p>
            </div>
          </>
        )}
      </div>
      <div className={`grid grid-cols-2 gap-px bg-slate-100 ${metrics.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4"}`}>
        {metrics.map((m) => (
          <div key={m.id} className={`bg-white p-4 text-center ${metrics.length % 2 && m.id === metrics[metrics.length - 1].id ? "col-span-2 md:col-span-1" : ""}`} data-testid={`score-${m.id}`}>
            <div className="text-2xl font-extrabold text-slate-900">{m.v}</div>
            <div className="text-xs font-semibold text-slate-600">{m.k}</div>
            <div className="text-[11px] text-slate-400">{m.sub}</div>
          </div>
        ))}
      </div>
      <details className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <summary className="cursor-pointer font-semibold text-slate-600">Karne nasıl hesaplanır?</summary>
        <p className="mt-2">Yalnızca sitede yayınlanmış şikayetler kullanılır. Puan: cevaplama oranı %35, çözüm oranı %30, ilk cevap hızı %20 (24 saat ve altı tam puan, 14 gün ve üstü sıfır) ve memnuniyet %15 (en az {SCORE_MIN_RATINGS} puan varsa; yoksa diğerleri oranlanır). Not: A ≥ 85, B ≥ 70, C ≥ 55, D ≥ 40, E &lt; 40. En az {SCORE_MIN_COMPLAINTS} şikayet olmadan not verilmez. Memnuniyet, şikayetçilerin çözüm sonrası verdiği puanların ortalamasıdır ve yalnızca puan varsa gösterilir.</p>
      </details>
    </section>
  );
}
