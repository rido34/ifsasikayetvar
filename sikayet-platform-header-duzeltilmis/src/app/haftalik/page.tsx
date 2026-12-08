import Link from "next/link";
import type { Metadata } from "next";
import { weeksWithData } from "@/lib/weekly";
import { isoWeekOf, weekLabel, weekSlug } from "@/lib/isoweek";
import { pageAlternates } from "@/config/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Haftalık En Çok Şikayet Edilen Firmalar",
  description: "Her hafta yayınlanan gerçek şikayetlere göre en çok şikayet edilen firmalar listesi. Haftalık arşiv.",
  alternates: pageAlternates("/haftalik"),
};

export default async function WeeklyIndex() {
  const weeks = await weeksWithData();
  const now = isoWeekOf(new Date());
  const nowSlug = weekSlug(now);
  const list = weeks.some((w) => w.slug === nowSlug) ? weeks : [{ ...now, slug: nowSlug, total: 0 }, ...weeks];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">📅 Haftalık En Çok Şikayet Edilenler</h1>
      <p className="mt-1 text-sm text-slate-500">Her hafta (Pazartesi–Pazar, Türkiye saati) sitede yayınlanan gerçek şikayetlerden otomatik hazırlanır.</p>
      <ul className="mt-6 grid gap-3" data-testid="week-index">
        {list.map((w) => (
          <li key={w.slug}>
            <Link href={`/haftalik/${w.slug}`} className="card flex items-center justify-between gap-3 p-4 hover:border-brand-300" data-testid="week-index-item">
              <span>
                <span className="block font-bold">{w.year} {w.week}. hafta {w.slug === nowSlug && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Bu hafta</span>}</span>
                <span className="text-sm text-slate-500">{weekLabel(w)}</span>
              </span>
              <span className="text-right text-sm"><b className="block">{w.total}</b><span className="text-xs text-slate-400">şikayet</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {weeks.length === 0 && <p className="mt-4 text-sm text-slate-500" data-testid="week-index-empty">Henüz yayınlanmış şikayet yok; ilk şikayetler yayınlandıkça haftalık listeler burada birikir.</p>}
    </div>
  );
}
