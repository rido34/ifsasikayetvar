import Link from "next/link";
import { fmtTl, TIER_ICON, type PlanConf } from "@/lib/plans";
import BlueTick from "@/components/BlueTick";

/** Üye paketi (Mavi tik) + "Firma mısın?" bölümü (3 firma paketi). Hoş geldin sayfasında koyu, profilde açık temada. */
export default function PackagePromo({ plans, blueTickPrice, dark = false }: { plans: PlanConf[]; blueTickPrice: number; dark?: boolean }) {
  const box = dark ? "border border-white/10 bg-white/[0.07] text-slate-100 backdrop-blur" : "card text-slate-700";
  const h = dark ? "text-white" : "text-slate-900";
  const sub = dark ? "text-slate-300" : "text-slate-500";
  return (
    <div className="grid gap-4 md:grid-cols-2" data-testid="package-promo">
      <section className={`min-w-0 rounded-2xl p-5 ${box}`} data-testid="promo-member">
        <div className="flex items-center gap-2"><BlueTick className="h-6 w-6" /><h2 className={`text-lg font-extrabold ${h}`}>Mavi tik · Doğrulanmış üye</h2></div>
        <div className="mt-2 flex items-end gap-1"><span className={`text-3xl font-extrabold ${h}`} data-testid="promo-bluetick-price">{fmtTl(blueTickPrice)}</span><span className={`pb-1 text-sm ${sub}`}>/ ay</span></div>
        <ul className="mt-3 space-y-1.5 text-sm">
          <li>✓ Adının yanında mavi tik ve “Doğrulanmış üye” rozeti</li>
          <li>✓ Öncelikli moderasyon ve öncelikli destek</li>
          <li>✓ Ayda 1 kez “Öne çıkan” şikayet, özel profil, daha fazla fotoğraf</li>
        </ul>
        <Link href="/mavi-tik" className={`mt-4 inline-flex rounded-xl px-4 py-2.5 text-sm font-bold ${dark ? "bg-sky-500 text-white hover:bg-sky-400" : "bg-sky-600 text-white hover:bg-sky-700"}`} data-testid="promo-bluetick-link">Mavi tik paketini gör</Link>
        <p className={`mt-2 text-xs ${sub}`}>İsteğe bağlı; üyeliğin ücretsiz kalır.</p>
      </section>
      <section className={`min-w-0 rounded-2xl p-5 ${box}`} data-testid="promo-firm">
        <h2 className={`text-lg font-extrabold ${h}`}>🏢 Firma mısın?</h2>
        <p className={`mt-1 text-sm ${sub}`}>Firman için 3 ücretli paket: doğrulanmış firma rozeti, kapak görseli, anında şikayet bildirimi, istatistikler ve daha fazlası.</p>
        <ul className="mt-3 space-y-2">
          {plans.map((p) => (
            <li key={p.tier} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${dark ? "bg-white/10" : "bg-slate-50"} ${p.popular ? "ring-1 ring-rose-400" : ""}`} data-testid={`promo-plan-${p.tier}`}>
              <span className="min-w-0 truncate font-bold">{TIER_ICON[p.tier]} {p.name}{p.popular && <span className="ml-2 rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">En popüler</span>}</span>
              <span className="shrink-0 font-extrabold">{fmtTl(p.priceMonthly)}<span className={`text-xs font-normal ${sub}`}> /ay</span></span>
            </li>
          ))}
        </ul>
        <Link href="/paketler" className={`mt-4 inline-flex rounded-xl px-4 py-2.5 text-sm font-bold ${dark ? "bg-gradient-to-r from-rose-500 to-orange-400 text-white hover:brightness-110" : "bg-violet-700 text-white hover:bg-violet-800"}`} data-testid="promo-plans-link">Tüm firma paketlerini gör</Link>
        <p className={`mt-2 text-xs ${sub}`}>Yıllık ödemede 2 ay bedava. Ücretsiz deneme yoktur.</p>
      </section>
    </div>
  );
}
