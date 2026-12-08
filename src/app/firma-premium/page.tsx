import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { canInteract } from "@/lib/access";
import { SITE_NAME } from "@/config/site";
import { FIRM_REMIND_DAYS } from "@/lib/premium";
import { PERIOD_DAYS, TIERS, TIER_ICON, TIER_PERKS, TIER_SLUG, activeTier, fmtTl, parsePeriod, priceOf, urlOf, type Period, type Tier } from "@/lib/plans";
import { loadPlans } from "@/lib/plans-server";
import { PremiumFirmBadge } from "@/components/PremiumFirm";
import FirmPremiumRequestForm from "@/components/forms/FirmPremiumRequestForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Paketi Başvurusu", robots: { index: false, follow: true } };
const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(d);

const SLUG_TIER: Record<string, Tier> = { standart: "STANDART", profesyonel: "PROFESYONEL", kurumsal: "KURUMSAL" };

/** Paket satın alma / başvuru adımı: paket + dönem seçilir (Paketler sayfasından), Shopier'de ödenir, sipariş numarası gönderilir. */
export default async function FirmPackageApply({ searchParams }: { searchParams: Promise<{ paket?: string; donem?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const company = user?.company ?? null;
  const owned = company ? activeTier(company) : null;
  const tier: Tier | null = SLUG_TIER[String(sp.paket || "").toLowerCase()] ?? owned;
  if (!tier) redirect("/paketler");
  const period: Period = parsePeriod(sp.donem) ?? "MONTHLY";
  const plans = await loadPlans();
  const plan = plans.find((p) => p.tier === tier)!;
  const price = priceOf(plan, period);
  const shopier = urlOf(plan, period);
  const last = company ? await db.firmPremiumRequest.findFirst({ where: { companyId: company.id }, orderBy: { createdAt: "desc" } }) : null;
  const pending = last?.status === "PENDING";
  const rejected = last?.status === "REJECTED";
  const isFirm = !!company?.claimed && !!user && canInteract(user);
  const days = PERIOD_DAYS[period];
  const q = (t: Tier, p: Period) => `/firma-premium?paket=${TIER_SLUG[t]}&donem=${p === "YEARLY" ? "yillik" : "aylik"}`;

  const buy = shopier ? (
    <a href={shopier} target="_blank" rel="noopener noreferrer" className="btn-primary w-full !bg-gradient-to-r !from-rose-500 !to-orange-400" data-testid="firmpremium-buy">{owned ? "Süreyi uzat / paketi yükselt" : "Satın al"} · {fmtTl(price)}</a>
  ) : (
    <div className="space-y-1.5 text-center">
      <button type="button" disabled className="btn-primary w-full !bg-slate-400" data-testid="firmpremium-buy-soon">Yakında</button>
      <Link href="/iletisim" className="text-xs font-semibold text-rose-700 underline" data-testid="firmpremium-contact">Bize ulaşın</Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#1d1745] via-[#2a1f6b] to-[#3a1d6e] p-6 text-white shadow-lg ring-1 ring-rose-400/30 sm:p-8" data-testid="firmpremium-summary">
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-2xl">{TIER_ICON[tier]}</span>
          <span className="rounded-full bg-rose-500/25 px-3 py-1 text-xs font-bold text-rose-100 ring-1 ring-rose-400/40">Seçtiğiniz paket</span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl" data-testid="firmpremium-planname">{plan.name}</h1>
        <div className="mt-3 flex items-end gap-1.5">
          <span className="text-5xl font-extrabold" data-testid="firmpremium-price">{fmtTl(price)}</span>
          <span className="pb-1.5 text-sm font-semibold text-slate-200">/ {period === "YEARLY" ? "yıl" : "ay"}</span>
        </div>
        <p className="mt-1 text-xs text-slate-300">{days} gün geçerli · otomatik yenilenmez{period === "YEARLY" ? " · 2 ay bedava" : ""}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold" data-testid="firmpremium-switch">
          {TIERS.map((t) => <Link key={t} href={q(t, period)} className={`rounded-full px-3 py-1.5 ring-1 ${t === tier ? "bg-white text-violet-900 ring-white" : "bg-white/10 text-slate-100 ring-white/25 hover:bg-white/20"}`}>{plans.find((p) => p.tier === t)!.name}</Link>)}
          <span className="mx-1 self-center text-white/30">|</span>
          {(["MONTHLY", "YEARLY"] as const).map((p) => <Link key={p} href={q(tier, p)} className={`rounded-full px-3 py-1.5 ring-1 ${p === period ? "bg-rose-500 text-white ring-rose-400" : "bg-white/10 text-slate-100 ring-white/25 hover:bg-white/20"}`}>{p === "MONTHLY" ? "Aylık" : "Yıllık"}</Link>)}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-extrabold">Pakete dahil olanlar</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
          {TIER_PERKS[tier].map((p) => <li key={p.text} className="flex gap-2"><span className="text-rose-600">{p.soon ? "⏳" : "✓"}</span><span>{p.text}{p.soon && <b className="ml-1 text-xs uppercase text-amber-700">yakında</b>}</span></li>)}
        </ul>
        <Link href="/paketler" className="mt-3 inline-block text-sm font-semibold text-violet-700 hover:underline" data-testid="firmpremium-all-plans">← Tüm paketleri karşılaştır</Link>
      </section>

      <section className="card space-y-4 p-5" data-testid="firmpremium-panel">
        {owned && company?.premiumUntil && (
          <div className="rounded-xl bg-violet-50 p-3 text-sm text-violet-900" data-testid="firmpremium-active">
            <PremiumFirmBadge tier={owned} /> <span className="ml-1"><b>{company.name}</b> için paketiniz <b>{fmtDate(company.premiumUntil)}</b> tarihine kadar geçerli. Ödeme yaparsanız süre bu tarihin üstüne eklenir (+{days} gün){owned !== tier ? `; paket ${plan.name} olarak güncellenir` : ""}.</span>
          </div>
        )}
        {!user ? (
          <>
            <p className="text-sm text-slate-600">Firma paketleri, sahiplenilmiş (onaylı) firma hesaplarına açıktır. Firma yetkilisi olarak giriş yapın.</p>
            <Link href={`/giris?next=${encodeURIComponent(q(tier, period))}`} className="btn-primary w-full" data-testid="firmpremium-login">Giriş yap</Link>
            <p className="text-center text-xs text-slate-500">Firmanız sitede kayıtlı mı? <Link href="/firmalar" className="font-semibold text-brand-700">Firmanızı bulup sahiplenin</Link></p>
          </>
        ) : !isFirm ? (
          <div className="space-y-2 text-sm text-slate-600" data-testid="firmpremium-notfirm">
            <p>Firma paketleri yalnızca <b>onaylı firma hesaplarına</b> açıktır. Hesabınız bir firmaya bağlı değil{user && !canInteract(user) ? " ya da e-posta adresiniz doğrulanmamış" : ""}.</p>
            <Link href="/firmalar" className="btn-outline">Firmanızı bulup sahiplenin</Link>
          </div>
        ) : (
          <>
            <div>
              <h2 className="flex items-center gap-2 font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-xs text-white">1</span> Shopier’den öde</h2>
              <p className="mb-3 mt-1 text-sm text-slate-600">Ödeme güvenli şekilde Shopier üzerinden alınır; kart bilgileri bu sitede girilmez ve saklanmaz. Bağlantı yeni sekmede açılır.</p>
              {buy}
              {!shopier && <p className="mt-2 text-xs text-slate-500">Bu paket ve dönem için ödeme bağlantısı çok yakında burada olacak.</p>}
            </div>
            <div>
              <h2 className="flex items-center gap-2 font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-xs text-white">2</span> Ödemeyi yaptım</h2>
              {pending ? (
                <div className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900" data-testid="firmpremium-pending">Başvurunuz inceleniyor (sipariş no: <b>{last!.orderNo}</b>). Sonuçlanınca firma hesabınıza bildirim gidecek.</div>
              ) : !shopier ? (
                <p className="mt-1 text-sm text-slate-500">Ödeme açıldığında, ödemeden sonra buradan başvuru formunu dolduracaksınız.</p>
              ) : (
                <>
                  <p className="mb-3 mt-1 text-sm text-slate-600">Ödemeden sonra Shopier sipariş numarasını gönderin. Ödemeyi kontrol edip <b>{company!.name}</b> için <b>{plan.name}</b> paketini ({period === "YEARLY" ? "yıllık" : "aylık"}) manuel olarak açıyoruz.</p>
                  {rejected && last && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" data-testid="firmpremium-rejected">Son başvurunuz onaylanmadı: {last.rejectReason || "Ödeme doğrulanamadı."} Bilgileri kontrol edip yeniden başvurabilirsiniz.</div>}
                  <FirmPremiumRequestForm defaultName={company!.name} plan={tier} period={period} />
                </>
              )}
            </div>
          </>
        )}
      </section>

      <section className="card space-y-2 p-5 text-sm text-slate-600" data-testid="firmpremium-legal">
        <p className="font-semibold text-slate-800">Abonelik otomatik yenilenmez; süre bitince yeniden ödeme gerekir.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Aylık ödeme 30, yıllık ödeme 365 gün geçerlidir. Süre bitince paket özellikleri kendiliğinden kapanır (kapak görseli ve şablonlar silinmez, yeniden ödemede geri gelir); bitmeden yaklaşık {FIRM_REMIND_DAYS} gün önce sitede bildirim alırsınız.</li>
          <li>Paketler; şikayetlerin yayınlanmasını, kaldırılmasını, sıralamaları, firma karnesini veya şikayetçilerin yorumlarını <b>etkilemez</b>. Olumsuz şikayetler gizlenmez; içerik kuralları herkes için aynıdır.</li>
          <li>{SITE_NAME} üyeliği ücretsizdir; ücretsiz deneme sunulmaz. Sorun yaşarsanız <Link href="/iletisim" className="font-semibold text-brand-700">İletişim</Link> sayfasından yazın.</li>
        </ul>
      </section>
    </div>
  );
}
