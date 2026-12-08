import { approvedPerLocalDay } from "./rawdb";
import { compareWeeks, isoWeekOf, weekOfLocalDay, weekSlug, type IsoWeek } from "./isoweek";

export type WeekSummary = IsoWeek & { slug: string; total: number };
/** Verisi olan haftalar (yeniden eskiye) */
export async function weeksWithData(): Promise<WeekSummary[]> {
  const days = await approvedPerLocalDay();
  const m = new Map<string, WeekSummary>();
  for (const { day, n } of days) {
    const w = weekOfLocalDay(day); const slug = weekSlug(w);
    const cur = m.get(slug) ?? { ...w, slug, total: 0 };
    cur.total += n; m.set(slug, cur);
  }
  const now = isoWeekOf(new Date());
  return [...m.values()].filter((w) => compareWeeks(w, now) <= 0).sort((a, b) => compareWeeks(b, a));
}
