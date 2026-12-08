import Link from "next/link";
import { db } from "@/lib/db";
import { companyScoreInput, firmDashboard } from "@/lib/rawdb";
import { computeScorecard, formatHours, GRADE_LABEL } from "@/lib/scorecard";
import { addWeeks, isoWeekOf, weekRange } from "@/lib/isoweek";
import { TEMPLATE_BODY_MAX, TEMPLATE_MAX, TEMPLATE_TITLE_MAX } from "@/lib/premium";
import { PERIOD_DAYS, TIER_SLUG, activeTier, renewalDue, daysLeft, tierRank } from "@/lib/plans";
import { loadPlans } from "@/lib/plans-server";
import { benchmark } from "@/lib/benchmark";
import { remindFirmIfExpiring } from "@/lib/premium-server";
import { deleteReplyTemplate, saveReplyTemplate } from "@/app/actions/firmapremium";
import { PremiumFirmBadge, PremiumGem } from "@/components/PremiumFirm";
import { GradeChip, Stars } from "@/components/FirmScorecard";
import CoverUpload from "@/components/forms/CoverUpload";
import { uploadsEnabled } from "@/lib/storage";

const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(d);
const fmtShort = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" }).format(d);

type Co = { id: string; name: string; premiumUntil: Date | null; planTier?: string | null; premiumNoticeFor: Date | null; coverKey: string | null };

/** Firma panelindeki paket bölümü: pakete göre özellikler (Standart / Profesyonel / Kurumsal); paket yoksa tanıtım. */
export default async function FirmPremiumPanel({ company, ok, err }: { company: Co; ok?: string; err?: string }) {
  const tier = activeTier(company);
  if (!tier) {
    return (
      <section className="card mt-6 flex flex-wrap items-center gap-4 border-violet-200 bg-violet-50/50 p-5" data-testid="premium-teaser">
        <PremiumGem className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <h2 className="font-extrabold text-violet-900">Firma paketleri</h2>
          <p className="text-sm text-violet-900/80">Doğrulanmış firma rozeti, kapak görseli, anında şikayet bildirimi, istatistik paneli, öne çıkan yerleşim ve daha fazlası.{company.premiumUntil ? ` Önceki paketiniz ${fmtDate(company.premiumUntil)} tarihinde bitti.` : ""}</p>
        </div>
        <Link href="/paketler" className="btn-primary !bg-violet-700 hover:!bg-violet-800" data-testid="premium-teaser-link">Paketleri incele</Link>
      </section>
    );
  }
  await remindFirmIfExpiring(company);
  const rank = tierRank(tier);
  const plans = await loadPlans();
  const planName = plans.find((p) => p.tier === tier)!.name;
  const left = daysLeft(company.premiumUntil);
  const due = renewalDue(company.premiumUntil);
  const renewHref = `/firma-premium?paket=${TIER_SLUG[tier]}&donem=aylik`;
  const now = isoWeekOf(new Date());
  const weeks = Array.from({ length: 8 }, (_, i) => addWeeks(now, i - 7));
  const [scoreIn, dash, templates, bench] = await Promise.all([
    rank >= 2 ? companyScoreInput(company.id) : Promise.resolve(null),
    rank >= 2 ? firmDashboard(company.id, weeks.map((w) => weekRange(w).start)) : Promise.resolve(null),
    rank >= 2 ? db.replyTemplate.findMany({ where: { companyId: company.id }, orderBy: { title: "asc" } }) : Promise.resolve([]),
    rank >= 3 ? benchmark(company.id) : Promise.resolve(null),
  ]);
  const s = scoreIn ? computeScorecard(scoreIn) : null;
  const max = dash ? Math.max(1, ...dash.weeks.map((w) => w.complaints)) : 1;
  return (
    <div className="mt-6 space-y-6" data-testid="premium-panel" data-tier={tier}>
      {due && (
        <section className="card flex flex-wrap items-center gap-3 border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" data-testid="renewal-banner" role="alert">
          <span className="text-xl">⏰</span>
          <span className="min-w-0 flex-1"><b>{planName}</b> paketinizin bitmesine <b>{left} gün</b> kaldı ({fmtDate(company.premiumUntil!)}). Abonelik otomatik yenilenmez; kesinti olmaması için şimdi yenileyin.</span>
          <Link href={renewHref} className="btn-primary !bg-amber-600 hover:!bg-amber-700" data-testid="renewal-link">Paketi yenile</Link>
        </section>
      )}
      <section className="card flex flex-wrap items-center gap-3 border-violet-200 bg-violet-50/60 p-4 text-sm text-violet-900" data-testid="premium-status">
        <PremiumFirmBadge tier={tier} />
        <span><b>{planName}</b> paketiniz <b>{fmtDate(company.premiumUntil!)}</b> tarihine kadar geçerli. Abonelik otomatik yenilenmez; uzatmak için yeniden ödeme yapın (aylık +{PERIOD_DAYS.MONTHLY}, yıllık +{PERIOD_DAYS.YEARLY} gün).</span>
        <Link href={renewHref} className="ml-auto font-semibold text-violet-800 underline" data-testid="premium-extend-link">Süreyi uzat</Link>
        <Link href="/paketler" className="font-semibold text-violet-800 underline" data-testid="premium-plans-link">Paketler</Link>
        {rank >= 2 && <Link href="/destek" className="font-semibold text-violet-800 underline" data-testid="premium-support-link">Öncelikli destek</Link>}
      </section>

      <section className="card space-y-1 p-5 text-sm text-slate-600" data-testid="premium-basics">
        <h2 className="text-lg font-extrabold text-slate-900">✅ Paketinizle gelenler</h2>
        <p>🔔 Firmanız hakkında yeni şikayet yayınlandığında <b>anında bildirim</b> alırsınız (sitede; e-posta gönderimi açıkken e-postayla da).</p>
        <p>🗓️ Her ayın başında bir önceki ayın <b>aylık özeti</b> bildirim olarak gelir.</p>
      </section>

      {rank < 2 && (
        <section className="card flex flex-wrap items-center gap-3 border-violet-200 bg-white p-5 text-sm" data-testid="upgrade-hint">
          <div className="min-w-0 flex-1"><b>Profesyonel’e geçin:</b> istatistik paneli, cevap şablonları, vurgulu resmi cevap, listelerde üst sıra ve öncelikli destek.</div>
          <Link href="/firma-premium?paket=profesyonel&donem=aylik" className="btn-primary !bg-violet-700 hover:!bg-violet-800">Yükselt</Link>
        </section>
      )}

      {rank >= 2 && s && dash && (
      <>
      <section className="card p-5" data-testid="premium-stats" aria-labelledby="istatistik">
        <h2 id="istatistik" className="text-lg font-extrabold">📊 İstatistik paneli</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 text-center">
            {s!.grade ? <><GradeChip grade={s!.grade} className="h-10 w-10 text-xl" /><div className="mt-1 text-xs text-slate-500">Karne: {GRADE_LABEL[s!.grade]} · {s!.score}/100</div><Stars value={s!.stars!} className="text-sm" /></> : <><div className="text-lg font-extrabold text-slate-400">—</div><div className="text-xs text-slate-500">Karne için yeterli veri yok</div></>}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xl font-extrabold">%{s!.responseRate}</div><div className="text-xs text-slate-500">Cevaplama oranı</div></div>
          <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xl font-extrabold">{s!.avgFirstResponseHours == null ? "—" : formatHours(s!.avgFirstResponseHours)}</div><div className="text-xs text-slate-500">Ort. ilk cevap süresi</div></div>
          <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xl font-extrabold">{s!.showSatisfaction ? `${s!.avgRating!.toFixed(1).replace(".", ",")} / 5` : "—"}</div><div className="text-xs text-slate-500">Memnuniyet{s!.rated ? ` (${s!.rated} puan)` : ""}</div></div>
        </div>
        <h3 className="mt-5 text-sm font-bold">Son 8 hafta: yayınlanan şikayet / cevaplanan</h3>
        <div className="mt-2 flex h-36 items-end gap-2" data-testid="premium-trend" role="img" aria-label={`Son 8 hafta şikayet sayıları: ${dash!.weeks.map((w) => w.complaints).join(", ")}`}>
          {dash!.weeks.map((w) => (
            <div key={w.start} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-bold text-slate-600">{w.complaints}</span>
              <div className="relative w-full rounded-t-md bg-slate-200" style={{ height: `${Math.max(4, (w.complaints / max) * 100)}%` }}>
                <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-violet-500" style={{ height: w.complaints ? `${(w.answered / w.complaints) * 100}%` : "0%" }} />
              </div>
              <span className="text-[10px] text-slate-400">{fmtShort(new Date(w.start))}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-slate-500"><span className="inline-block h-2 w-2 rounded-sm bg-violet-500" /> cevaplanan <span className="ml-2 inline-block h-2 w-2 rounded-sm bg-slate-200" /> cevapsız · haftalar Pazartesi başlar (TR saati)</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold">Kategori dağılımı</h3>
            {dash!.categories.length ? <ul className="mt-1 space-y-1 text-sm">{dash!.categories.map((c) => <li key={c.name} className="flex justify-between"><span>{c.name}</span><b>{c.n}</b></li>)}</ul> : <p className="mt-1 text-sm text-slate-500">Henüz şikayet yok.</p>}
          </div>
          <div>
            <h3 className="text-sm font-bold">En uzun bekleyen cevapsız şikayetler</h3>
            {dash!.waiting.length ? <ul className="mt-1 space-y-1 text-sm" data-testid="premium-waiting">{dash!.waiting.map((c) => <li key={c.id}><Link href={`/sikayet/${c.id}`} className="block hover:text-violet-700"><span className="line-clamp-1 font-semibold">{c.title}</span><span className="text-xs text-slate-500">{fmtDate(new Date(c.at))} tarihinden beri</span></Link></li>)}</ul> : <p className="mt-1 text-sm text-slate-500">Cevap bekleyen şikayet yok. 👏</p>}
          </div>
        </div>
      </section>

      </>
      )}

      {uploadsEnabled() && (
        <section className="card p-5" data-testid="premium-cover">
          <h2 className="mb-2 text-lg font-extrabold">🖼️ Firma sayfası kapak görseli</h2>
          <CoverUpload coverKey={company.coverKey} endpoint="/api/firma-kapak" label="Kapak görseli" testId="firm-cover-upload" />
        </section>
      )}


      {rank >= 3 && (
        <section className="card space-y-4 p-5" data-testid="kurumsal-tools">
          <h2 className="text-lg font-extrabold">🏛️ Kurumsal araçlar</h2>
          <div className="rounded-xl bg-slate-50 p-4">
            <h3 className="font-bold">Şikayetleri dışa aktar (CSV / Excel)</h3>
            <p className="mt-1 text-sm text-slate-600">Yayındaki tüm şikayetlerinizi (başlık, kategori, tarih, çözüldü mü, puan, cevap durumu, bağlantı) Excel’de açılan CSV olarak indirin. Şikayetçi kimlik bilgileri dahil edilmez.</p>
            <a href="/api/firma-export" className="btn-primary mt-3 !bg-violet-700 hover:!bg-violet-800" data-testid="export-csv" download>CSV indir</a>
          </div>
          <div className="rounded-xl bg-slate-50 p-4" data-testid="benchmark">
            <h3 className="font-bold">Rakip karşılaştırması</h3>
            {bench && bench.peers > 0 ? (
              <>
                <p className="mt-1 text-sm text-slate-600">Karne için yeterli verisi olan <b>{bench.peers}</b> firma arasında karşılaştırma (yalnızca yayındaki gerçek şikayet verisi).</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-white p-3 text-center"><div className="text-xl font-extrabold">{bench.mine ? `${bench.mine.score}/100` : "—"}</div><div className="text-xs text-slate-500">Sizin karne puanınız</div></div>
                  <div className="rounded-lg bg-white p-3 text-center"><div className="text-xl font-extrabold">{bench.avgScore}/100</div><div className="text-xs text-slate-500">Ortalama puan</div></div>
                  <div className="rounded-lg bg-white p-3 text-center"><div className="text-xl font-extrabold">{bench.rank ? `${bench.rank}. / ${bench.peers}` : "—"}</div><div className="text-xs text-slate-500">Sıranız</div></div>
                  <div className="rounded-lg bg-white p-3 text-center"><div className="text-xl font-extrabold">%{bench.avgResponse}</div><div className="text-xs text-slate-500">Ort. cevaplama oranı{bench.mine ? ` (siz %${bench.mine.responseRate})` : ""}</div></div>
                </div>
                {!bench.mine && <p className="mt-2 text-xs text-slate-500">Firmanızın henüz karne için yeterli şikayeti yok; sıralamaya girmediniz.</p>}
                {bench.top.length > 0 && <ol className="mt-3 space-y-1 text-sm" data-testid="benchmark-top">{bench.top.map((t, i) => <li key={t.slug} className="flex justify-between gap-2"><span>{i + 1}. <Link href={`/firma/${t.slug}`} className="font-semibold hover:text-violet-700">{t.name}</Link></span><b>{t.score}/100</b></li>)}</ol>}
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-500" data-testid="benchmark-empty">Karşılaştırma için henüz yeterli veri yok (en az 5 şikayeti olan firmalar karşılaştırmaya girer).</p>
            )}
          </div>
          <p className="text-sm text-slate-500">👥 Birden fazla yetkili kullanıcı: <b className="uppercase text-amber-700">yakında</b></p>
        </section>
      )}

      {rank >= 2 && (
      <section id="sablonlar" className="card space-y-4 p-5" data-testid="premium-templates">
        <div>
          <h2 className="text-lg font-extrabold">📝 Cevap şablonları <span className="text-sm font-semibold text-slate-400">({templates.length}/{TEMPLATE_MAX})</span></h2>
          <p className="text-sm text-slate-500">Şikayet sayfasında firma cevabı yazarken “Şablondan ekle” ile kullanılır. <code>{"{musteri}"}</code> → “Değerli müşterimiz”, <code>{"{firma}"}</code> → firma adınız. Göndermeden önce şikayete göre düzenleyin.</p>
        </div>
        {ok && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" data-testid="template-msg">{ok}</div>}
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" data-testid="template-err">{err}</div>}
        {templates.map((t) => (
          <details key={t.id} className="rounded-xl border border-slate-200" data-testid="template-item">
            <summary className="cursor-pointer p-3 font-semibold">{t.title}</summary>
            <form action={saveReplyTemplate} className="space-y-2 border-t border-slate-100 p-3">
              <input type="hidden" name="id" value={t.id} />
              <input name="title" defaultValue={t.title} required maxLength={TEMPLATE_TITLE_MAX} className="input" aria-label="Şablon adı" />
              <textarea name="body" defaultValue={t.body} required rows={4} maxLength={TEMPLATE_BODY_MAX} className="input" aria-label="Şablon metni" />
              <div className="flex gap-2"><button className="btn-primary">Güncelle</button><button formAction={deleteReplyTemplate} className="btn-outline text-rose-700" data-testid="template-delete">Sil</button></div>
            </form>
          </details>
        ))}
        {templates.length < TEMPLATE_MAX && (
          <form action={saveReplyTemplate} className="space-y-2 rounded-xl bg-slate-50 p-3" data-testid="template-new">
            <div className="text-sm font-bold">Yeni şablon</div>
            <input name="title" required maxLength={TEMPLATE_TITLE_MAX} placeholder="Şablon adı (ör. Kargo gecikmesi)" className="input" aria-label="Yeni şablon adı" />
            <textarea name="body" required rows={4} maxLength={TEMPLATE_BODY_MAX} placeholder="{musteri}, yaşadığınız sorun için özür dileriz. Siparişinizi kontrol edip size en kısa sürede dönüş yapacağız. – {firma} Müşteri Hizmetleri" className="input" aria-label="Yeni şablon metni" />
            <button className="btn-primary !bg-violet-700 hover:!bg-violet-800">Şablonu kaydet</button>
          </form>
        )}
      </section>
      )}
    </div>
  );
}
