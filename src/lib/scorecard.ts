// Firma karnesi: yalnızca yayındaki gerçek şikayet verisinden hesaplanır. Az veride not verilmez ("Yeterli veri yok").
export const SCORE_MIN_COMPLAINTS = 5; // not için gereken en az yayındaki şikayet
export const SCORE_MIN_RATINGS = 3; // memnuniyetin nota katılması için gereken en az puan

export type ScoreInput = { total: number; answered: number; resolved: number; avgFirstResponseHours: number | null; rated: number; avgRating: number | null };
export type Grade = "A" | "B" | "C" | "D" | "E";
export type Scorecard = ScoreInput & {
  responseRate: number; // 0-100
  resolutionRate: number; // 0-100
  enough: boolean;
  score: number | null; // 0-100
  grade: Grade | null;
  stars: number | null; // 0-5, yarım adım
  showSatisfaction: boolean;
};

/** İlk cevap hızı puanı: 24 saat ve altı 100; 14 gün ve üstü 0; arası logaritmik. */
export function speedScore(hours: number): number {
  if (hours <= 24) return 100;
  if (hours >= 336) return 0;
  return Math.round(100 * (1 - Math.log(hours / 24) / Math.log(336 / 24)));
}

export function gradeOf(score: number): Grade {
  return score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "E";
}

export function computeScorecard(i: ScoreInput): Scorecard {
  const responseRate = i.total ? Math.round((i.answered / i.total) * 100) : 0;
  const resolutionRate = i.total ? Math.round((i.resolved / i.total) * 100) : 0;
  const enough = i.total >= SCORE_MIN_COMPLAINTS;
  const showSatisfaction = i.rated > 0 && i.avgRating != null;
  let score: number | null = null;
  if (enough) {
    // Ağırlıklar: cevaplama %35, çözüm %30, hız %20, memnuniyet %15 (yeterli puan yoksa memnuniyet dışarıda bırakılır, diğerleri oranlanır)
    const parts: [number, number][] = [[responseRate, 35], [resolutionRate, 30], [i.avgFirstResponseHours == null ? 0 : speedScore(i.avgFirstResponseHours), 20]];
    if (i.rated >= SCORE_MIN_RATINGS && i.avgRating != null) parts.push([((i.avgRating - 1) / 4) * 100, 15]);
    const wsum = parts.reduce((a, [, w]) => a + w, 0);
    score = Math.round(parts.reduce((a, [v, w]) => a + v * w, 0) / wsum);
  }
  return { ...i, responseRate, resolutionRate, enough, score, grade: score == null ? null : gradeOf(score), stars: score == null ? null : Math.round((score / 20) * 2) / 2, showSatisfaction };
}

/** "3 saat", "1,5 gün" gibi okunur süre */
export function formatHours(h: number): string {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} dakika`;
  if (h < 48) return `${Math.round(h)} saat`;
  const d = h / 24;
  return `${d < 10 ? d.toFixed(1).replace(".", ",").replace(",0", "") : Math.round(d)} gün`;
}

export const GRADE_STYLE: Record<Grade, string> = {
  A: "bg-emerald-600 text-white",
  B: "bg-lime-500 text-white",
  C: "bg-amber-400 text-amber-950",
  D: "bg-orange-500 text-white",
  E: "bg-rose-600 text-white",
};
export const GRADE_LABEL: Record<Grade, string> = { A: "Çok iyi", B: "İyi", C: "Orta", D: "Zayıf", E: "Çok zayıf" };
