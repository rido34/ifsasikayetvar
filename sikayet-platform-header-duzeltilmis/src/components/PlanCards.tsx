"use client";
import Link from "next/link";
import { useState } from "react";
import type { Perk, Period, Tier } from "@/lib/plans";

export type PlanCard = { tier: Tier; slug: string; icon: string; name: string; priceM: number; priceY: number; hasM: boolean; hasY: boolean; popular: boolean; perks: Perk[]; blurb: string };
const tl = (n: number) => `${new Intl.NumberFormat("tr-TR").format(n)} TL`;

/** Fiyat kartları: masaüstünde yan yana 3, mobilde alt alta; aylık/yıllık geçişi (yıllık = 10 × aylık, "2 ay bedava"). */
export default function PlanCards({ cards, initialPeriod = "MONTHLY", currentTier = null, tone = "dark" }: { cards: PlanCard[]; initialPeriod?: Period; currentTier?: Tier | null; tone?: "dark" | "light" }) {
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const yearly = period === "YEARLY";
  const dark = tone === "dark";
  return (
    <div>
      <div className="flex justify-center">
        <div role="tablist" aria-label="Ödeme dönemi" className={`inline-flex rounded-full p-1 ${dark ? "bg-white/10 ring-1 ring-white/15" : "bg-slate-200"}`} data-testid="period-toggle">
          {(["MONTHLY", "YEARLY"] as const).map((p) => (
            <button key={p} type="button" role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} data-testid={`period-${p === "YEARLY" ? "yearly" : "monthly"}`}
              className={`rounded-full px-4 py-2 text-sm font-bold transition sm:px-6 ${period === p ? "bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/30" : dark ? "text-slate-200 hover:text-white" : "text-slate-600 hover:text-slate-900"}`}>
              {p === "MONTHLY" ? "Aylık" : <>Yıllık <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] ${period === p ? "bg-white/25" : "bg-emerald-400/20 text-emerald-300"}`}>2 ay bedava</span></>}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-3 lg:gap-6" data-testid="plan-cards">
        {cards.map((c) => {
          const price = yearly ? c.priceY : c.priceM;
          const has = yearly ? c.hasY : c.hasM;
          const current = currentTier === c.tier;
          const href = `/firma-premium?paket=${c.slug}&donem=${yearly ? "yillik" : "aylik"}`;
          return (
            <article key={c.tier} data-testid={`plan-${c.tier}`} data-popular={c.popular ? "1" : "0"}
              className={`relative flex min-w-0 flex-col rounded-3xl p-6 sm:p-7 ${c.popular ? "border-2 border-rose-400 bg-gradient-to-b from-[#3a1d6e] to-[#241a5a] shadow-[0_0_45px_-8px_rgba(244,63,94,.55)] lg:-my-3 lg:py-9" : "border border-white/10 bg-white/[0.06] backdrop-blur"}`}>
              {c.popular && <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-4 py-1 text-xs font-extrabold uppercase tracking-wide text-white shadow-lg shadow-rose-500/40" data-testid="plan-popular">En popüler</span>}
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-2xl">{c.icon}</span>
                <div className="min-w-0"><h3 className="truncate text-xl font-extrabold text-white" data-testid={`plan-name-${c.tier}`}>{c.name}</h3><p className="text-xs text-slate-300">{c.blurb}</p></div>
              </div>
              <div className="mt-5">
                <div className="flex items-end gap-1.5"><span className="text-4xl font-extrabold text-white sm:text-5xl" data-testid={`plan-price-${c.tier}`}>{tl(price)}</span><span className="pb-1.5 text-sm font-semibold text-slate-300">/ {yearly ? "yıl" : "ay"}</span></div>
                <p className="mt-1 h-5 text-xs text-slate-300">{yearly ? <>Aylık {tl(Math.round(c.priceY / 12))} · <b className="text-emerald-300">{tl(c.priceM * 12 - c.priceY)} tasarruf</b></> : <>Yıllıkta {tl(c.priceY)} <span className="text-emerald-300">(2 ay bedava)</span></>}</p>
              </div>
              {current ? (
                <Link href="/firma-paneli" className="mt-5 inline-flex items-center justify-center rounded-xl border border-emerald-400/60 bg-emerald-400/10 px-4 py-3 text-sm font-bold text-emerald-200" data-testid={`plan-cta-${c.tier}`}>✓ Mevcut paketiniz · Yönet</Link>
              ) : has ? (
                <Link href={href} className={`mt-5 inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-110 ${c.popular ? "bg-gradient-to-r from-rose-500 to-orange-400 shadow-lg shadow-rose-500/30" : "bg-white/15 ring-1 ring-white/25 hover:bg-white/25"}`} data-testid={`plan-cta-${c.tier}`}>Paketi seç</Link>
              ) : (
                <div className="mt-5 space-y-1.5 text-center">
                  <button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-slate-300" data-testid={`plan-soon-${c.tier}`}>Yakında</button>
                  <Link href="/iletisim" className="text-xs font-semibold text-rose-300 underline" data-testid={`plan-contact-${c.tier}`}>Bize ulaşın</Link>
                </div>
              )}
              <ul className="mt-6 space-y-3 text-sm text-slate-100">
                {c.perks.map((p) => (
                  <li key={p.text} className="flex gap-2.5">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${p.soon ? "bg-white/10 text-slate-300" : "bg-rose-500/90 text-white"}`}>{p.soon ? "⏳" : "✓"}</span>
                    <span className="min-w-0"><span className="font-semibold">{p.text}</span>{p.soon && <span className="ml-1.5 rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200" data-testid="perk-soon">yakında</span>}{p.hint && <span className="block text-xs text-slate-300">{p.hint}</span>}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
