import { db } from "@/lib/db";
import { scoreInputs } from "@/lib/rawdb";
import { SCORE_MIN_COMPLAINTS, computeScorecard } from "@/lib/scorecard";

export type Benchmark = {
  peers: number;
  avgScore: number;
  avgResponse: number;
  rank: number | null;
  mine: { score: number; responseRate: number } | null;
  top: { name: string; slug: string; score: number }[];
};

/** Kurumsal "rakip karşılaştırması": yalnızca karne için yeterli verisi olan (≥5 yayındaki şikayet) firmalar; gerçek veri. */
export async function benchmark(companyId: string): Promise<Benchmark> {
  const inputs = await scoreInputs(SCORE_MIN_COMPLAINTS);
  const rows = [...inputs.entries()].map(([id, i]) => ({ id, c: computeScorecard(i) })).filter((r) => r.c.score != null);
  if (!rows.length) return { peers: 0, avgScore: 0, avgResponse: 0, rank: null, mine: null, top: [] };
  rows.sort((a, b) => b.c.score! - a.c.score!);
  const avg = (f: (r: (typeof rows)[number]) => number) => Math.round(rows.reduce((a, r) => a + f(r), 0) / rows.length);
  const idx = rows.findIndex((r) => r.id === companyId);
  const topRows = rows.slice(0, 5);
  const names = await db.company.findMany({ where: { id: { in: topRows.map((r) => r.id) } }, select: { id: true, name: true, slug: true } });
  const nm = new Map(names.map((n) => [n.id, n]));
  return {
    peers: rows.length,
    avgScore: avg((r) => r.c.score!),
    avgResponse: avg((r) => r.c.responseRate),
    rank: idx >= 0 ? idx + 1 : null,
    mine: idx >= 0 ? { score: rows[idx].c.score!, responseRate: rows[idx].c.responseRate } : null,
    top: topRows.filter((r) => nm.has(r.id)).map((r) => ({ name: nm.get(r.id)!.name, slug: nm.get(r.id)!.slug, score: r.c.score! })),
  };
}
