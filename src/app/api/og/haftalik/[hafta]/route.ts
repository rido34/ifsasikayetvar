import { weeklyData } from "@/lib/rawdb";
import { compareWeeks, isoWeekOf, parseWeekSlug, weekLabel, weekRange, weekSlug } from "@/lib/isoweek";
import { cachedPng, renderCard } from "@/lib/og/image";

// Haftalık liste paylaşım görseli (1200x630 PNG): ilk 3 firma ve şikayet sayıları, yalnızca gerçek veri.
export async function GET(_: Request, { params }: { params: Promise<{ hafta: string }> }) {
  const slug = (await params).hafta.replace(/\.png$/, "");
  const w = parseWeekSlug(slug);
  if (!w || slug !== weekSlug(w) || compareWeeks(w, isoWeekOf(new Date())) > 0) return new Response("Bulunamadı", { status: 404 });
  const { start, end } = weekRange(w);
  const d = await weeklyData(start, end, 3);
  const rows = d.firms.map((f, i) => `${i + 1}. ${f.name} · ${f.n} şikayet`);
  const lines = d.total ? [`Bu hafta yayınlanan toplam şikayet: ${d.total}`] : ["Bu hafta yayınlanmış şikayet yok."];
  const key = `haftalik-${slug}-${d.total}-${d.firms.map((f) => `${f.id}:${f.n}`).join(",")}`;
  return cachedPng(key, () => renderCard({ kicker: `${w.year} ${w.week}. hafta · ${weekLabel(w)}`, title: "En çok şikayet edilen firmalar", rows, lines, accent: [225, 29, 72], footer: "ifsasikayetvar.com/haftalik · Haftalık en çok şikayet edilenler" }));
}
