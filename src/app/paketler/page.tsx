import Link from "next/link";
import { SITE_NAME, pageAlternates } from "@/config/site";
import { currentUser } from "@/lib/session";
import { getPriceTl } from "@/lib/verified-server";
import { activeTier, fmtTl, parsePeriod } from "@/lib/plans";
import { toCards } from "@/lib/plan-cards";
import { loadPlans } from "@/lib/plans-server";
import PlanCards from "@/components/PlanCards";
import AdSlot from "@/components/AdSlot";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const plans = await loadPlans();
  return {
    title: "Firma Paketleri ve Fiyatlar",
    description: `${SITE_NAME} firma paketleri: ${plans.map((p) => `${p.name} ${fmtTl(p.priceMonthly)}/ay`).join(", ")}. Doğrulanmış firma rozeti, kapak görseli, istatistik paneli, öne çıkan yerleşim ve daha fazlası. Yıllıkta 2 ay bedava.`,
    alternates: pageAlternates("/paketler"),
  };
}

export default async function Packages({ searchParams }: { searchParams: Promise<{ donem?: string }> }) {
  const { donem } = await searchParams;
  const [plans, user, blueTick] = await Promise.all([loadPlans(), currentUser(), getPriceTl()]);
  const current = user?.company ? activeTier(user.company) : null;
  return (
    <><AdSlot slot="packages-top" /><div className="-mt-px bg-gradient-to-br from-[#1d1745] via-[#2a1f6b] to-[#14586b] text-white" data-testid="packages-page">
      <div className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-rose-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-200 ring-1 ring-rose-400/40">Firmalar için</span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">Firmanız için <span className="bg-gradient-to-r from-amber-300 to-rose-300 bg-clip-text text-transparent">doğru paketi</span> seçin</h1>
            <p className="mt-3 text-sm text-slate-200 sm:text-base">{SITE_NAME} üyeliği ücretsizdir. Firma paketleri, müşterilerinize daha görünür ve hızlı cevap vermeniz içindir. Abonelik otomatik yenilenmez.</p>
          </div>
          <div className="mt-10">
            <PlanCards cards={toCards(plans)} initialPeriod={parsePeriod(donem) ?? "MONTHLY"} currentTier={current} />
            <section className="mt-10 rounded-2xl border border-white/15 bg-white/[0.06] p-4 sm:p-6" aria-labelledby="plan-compare-title">
              <div className="mb-4 text-center"><h2 id="plan-compare-title" className="text-xl font-extrabold text-white sm:text-2xl">Paket özelliklerini karşılaştırın</h2><p className="mt-1 text-sm text-slate-200">İhtiyacınıza uygun özellikleri tek tabloda inceleyin.</p></div>
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                  <thead><tr className="bg-white/10"><th scope="col" className="px-4 py-3 font-bold text-white">Özellik</th>{toCards(plans).map((plan)=><th key={plan.tier} scope="col" className="px-4 py-3 font-bold text-white">{plan.name}</th>)}</tr></thead>
                  <tbody>{Array.from(new Map(toCards(plans).flatMap((plan)=>plan.perks.filter((perk)=>!perk.soon).map((perk)=>[perk.text,perk] as const))).values()).map((perk)=>(
                    <tr key={perk.text} className="border-t border-white/10 odd:bg-white/[0.025]">
                      <th scope="row" className="px-4 py-3 font-medium text-slate-100">{perk.text}</th>
                      {toCards(plans).map((plan)=>{const item=plan.perks.find((entry)=>entry.text===perk.text);return <td key={plan.tier} className="px-4 py-3 text-center text-slate-200">{item ? item.soon ? <span className="text-amber-200">Yakında</span> : <span className="font-bold text-emerald-300" aria-label="Dahil">✓</span> : <span className="text-slate-400" aria-label="Dahil değil">—</span>}</td>;})}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          </div>
          <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2">
            <section className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-sm text-slate-100" data-testid="packages-fair">
              <h2 className="font-extrabold text-white">Dürüst olalım 🤝</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-200">
                <li>Hiçbir paket şikayetleri <b>silmez, gizlemez ya da sıralamasını değiştirmez</b>. İçerik kuralları herkes için aynıdır.</li>
                <li>Firma karnesi yalnızca gerçek şikayet verisinden hesaplanır; paket karneyi etkilemez.</li>
                <li>Ödeme Shopier üzerinden alınır; kart bilgisi bu sitede girilmez. Ödemeden sonra sipariş numaranızı gönderirsiniz, kontrol edip paketi manuel açarız.</li>
                <li>Aylık paket 30, yıllık paket 365 gün sürer. Bitmeden 3 gün önce bildirim alırsınız.</li>
              </ul>
            </section>
            <section className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-sm text-slate-100" data-testid="packages-members">
              <h2 className="font-extrabold text-white">Firma değil misiniz? 🙋</h2>
              <p className="mt-2 text-slate-200">Üyelik ücretsiz. Üyeler için isteğe bağlı <b className="text-white">Mavi tik</b> (Doğrulanmış üye) paketi {fmtTl(blueTick)}/ay: mavi tik rozeti, kapak fotoğrafı, öne çıkarma ve öncelikli destek. Firma paketlerinden ayrıdır.</p>
              <Link href="/mavi-tik" className="mt-3 inline-flex rounded-xl bg-white/15 px-4 py-2 text-sm font-bold ring-1 ring-white/25 hover:bg-white/25" data-testid="packages-bluetick-link">Mavi tik paketini gör →</Link>
            </section>
          </div>
          <p className="mt-8 text-center text-xs text-slate-300">Sorunuz mu var? <Link href="/iletisim" className="font-semibold text-rose-300 underline">Bize ulaşın</Link> · Firmanızı henüz sahiplenmediyseniz önce <Link href="/firmalar" className="font-semibold text-rose-300 underline">firma sayfanızı bulup sahiplenin</Link>.</p>
        </div>
        <section className="mx-auto mt-10 max-w-5xl" aria-labelledby="package-faq-title">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-rose-200">Karar vermeden önce</p>
            <h2 id="package-faq-title" className="mt-2 text-2xl font-black text-white sm:text-3xl">Paketler hakkında merak edilenler</h2>
            <p className="mt-2 text-sm text-slate-200">Firma profilinizi ve ihtiyaçlarınızı değerlendirerek size uygun seçeneği belirleyin.</p>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {[
              ["Paket alınca şikayetler silinir mi?", "Hayır. Hiçbir paket şikayetleri sildirmez, gizlemez veya organik sıralamayı değiştirmez."],
              ["Abonelik otomatik yenilenir mi?", "Hayır. Paket süresi sonunda otomatik tahsilat yapılmaz. Yenileme kararını siz verirsiniz."],
              ["Ödeme nasıl tamamlanır?", "Ödeme Shopier üzerinden yapılır. Sipariş numaranız kontrol edildikten sonra paket hesabınıza tanımlanır."],
              ["Hangi paketi seçmeliyim?", "Önce firmanızın profilini sahiplenin; ihtiyaç duyduğunuz görünürlük ve yönetim özelliklerine göre paket seçin."]
            ].map(([question, answer]) => (
              <article key={question} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 sm:p-5">
                <h3 className="font-bold text-white">{question}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-200">{answer}</p>
              </article>
            ))}
          </div>
          <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.08] p-5 text-center sm:flex-row sm:text-left">
            <div><h3 className="font-extrabold text-white">Kararsız mı kaldınız?</h3><p className="mt-1 text-sm text-slate-200">Paket seçmeden önce ekibimize danışabilirsiniz.</p></div>
            <Link href="/iletisim" className="inline-flex shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-indigo-950 hover:bg-rose-50">Destek ekibine ulaşın</Link>
          </div>
        </section>
      </div>
    </div><AdSlot slot="packages-bottom" /></>
  );
}
