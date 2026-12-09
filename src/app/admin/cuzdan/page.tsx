import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { listAdPlacementPrices, listWalletTopUps } from "@/lib/company-wallet";
import { reviewCompanyWalletTopUp, saveCompanyAdPrice } from "@/app/actions/company-wallet";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Cüzdanları" };
const money = (n: number) => (n / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

export default async function AdminWalletPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [requests, prices] = await Promise.all([listWalletTopUps(), listAdPlacementPrices()]);
  const pending = requests.filter(r => r.status === "PENDING");
  const pendingTotal = pending.reduce((sum, r) => sum + r.amountKurus, 0);
  const approved = requests.filter(r => r.status === "APPROVED").length;
  return <main className="mx-auto max-w-6xl px-4 py-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-indigo-600">Yönetim / Firma finansı</p><h1 className="mt-1 text-3xl font-black">Firma cüzdanları</h1><p className="mt-2 text-sm text-slate-500">Ödeme taleplerini, bakiye yüklemelerini ve reklam alanı fiyatlarını tek yerden yönetin.</p></div><Link href="/admin/ozet" className="btn-outline">← Yönetim kokpiti</Link></div>
    {sp.saved && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">İşlem başarıyla kaydedildi.</div>}
    {sp.error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800">{sp.error === "price" ? "Geçerli bir TL fiyatı girin." : sp.error === "placement" ? "Reklam alanı tanınmadı." : "İşlem tamamlanamadı. Bilgileri kontrol edip tekrar deneyin."}</div>}
    <section className="mt-6 grid gap-3 sm:grid-cols-3">
      <div className="card p-5"><p className="text-xs font-bold text-slate-500">Onay bekleyen talep</p><p className="mt-2 text-3xl font-black tabular-nums">{pending.length}</p><p className="mt-1 text-xs text-slate-500">İnceleme sırasındaki ödemeler</p></div>
      <div className="card p-5"><p className="text-xs font-bold text-slate-500">Bekleyen toplam tutar</p><p className="mt-2 text-3xl font-black tabular-nums">{money(pendingTotal)}</p><p className="mt-1 text-xs text-slate-500">Onaylanırsa firmalara aktarılacak</p></div>
      <div className="card p-5"><p className="text-xs font-bold text-slate-500">Onaylanan talepler</p><p className="mt-2 text-3xl font-black tabular-nums">{approved}</p><p className="mt-1 text-xs text-slate-500">Son 300 talep içindeki kayıt</p></div>
    </section>
    <section className="card mt-7 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-black">Reklam alanı günlük fiyatları</h2><p className="mt-1 text-sm text-slate-500">Fiyatları TL/gün olarak güncelleyin.</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{prices.length} reklam alanı</span></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {prices.map(p => <form key={p.placement} action={saveCompanyAdPrice} className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 p-3">
          <input type="hidden" name="placement" value={p.placement}/>
          <label className="min-w-0 flex-1 text-sm font-semibold">{p.placement}<input name="price" className="input mt-1" inputMode="decimal" defaultValue={(p.pricePerDayKurus/100).toFixed(2)} required /></label>
          <button className="btn-outline">Kaydet</button>
        </form>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">0 TL, ücretsiz alan anlamına gelir. Mevcut kampanya fiyatları geriye dönük değiştirilmez.</p>
    </section>
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-black">Cüzdan yükleme talepleri</h2><p className="mt-1 text-sm text-slate-500">Bekleyen talepler listenin en üstünde gösterilir.</p></div><span className="text-xs text-slate-400">En fazla 300 kayıt</span></div>
      <div className="mt-4 space-y-3">
        {requests.map(r => <article key={r.id} className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-bold">{r.companyName}</h3><p className="mt-1 break-all text-xs text-slate-500">{new Date(r.createdAt).toLocaleString("tr-TR")} · Referans: {r.paymentReference}</p></div><div className="text-right"><strong className="text-xl tabular-nums">{money(r.amountKurus)}</strong><p className="mt-1 text-xs font-bold">{r.status === "PENDING" ? <span className="text-amber-700">● Onay bekliyor</span> : r.status === "APPROVED" ? <span className="text-emerald-700">✓ Onaylandı</span> : <span className="text-rose-700">✕ Reddedildi</span>}</p></div></div>
          {r.note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{r.note}</p>}
          {r.adminNote && <p className="mt-2 text-xs text-slate-500">Yönetici notu: {r.adminNote}</p>}
          {r.status === "PENDING" && <form action={reviewCompanyWalletTopUp} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]"><input type="hidden" name="id" value={r.id}/><input name="note" className="input" placeholder="Yönetici notu (isteğe bağlı)"/><button name="decision" value="APPROVE" className="btn-primary">Ödemeyi onayla</button><button name="decision" value="REJECT" className="btn-danger">Reddet</button></form>}
        </article>)}
        {!requests.length && <div className="card p-8 text-center text-sm text-slate-500">Henüz cüzdan yükleme talebi yok.</div>}
      </div>
    </section>
  </main>;
}
