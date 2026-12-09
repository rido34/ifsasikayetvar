import { requireAdmin } from "@/lib/session";
import { listAdPlacementPrices, listWalletTopUps } from "@/lib/company-wallet";
import { reviewCompanyWalletTopUp, saveCompanyAdPrice } from "@/app/actions/company-wallet";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Cüzdanları" };
const money = (n: number) => (n / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

export default async function AdminWalletPage() {
  await requireAdmin();
  const [requests, prices] = await Promise.all([listWalletTopUps(), listAdPlacementPrices()]);
  return <main className="mx-auto max-w-6xl px-4 py-7">
    <h1 className="text-3xl font-black">Firma cüzdanları ve reklam ücretleri</h1>
    <p className="mt-2 text-sm text-slate-500">Yükleme taleplerini kontrol edin; yalnızca onaylanan ödemeler firma bakiyesine eklenir.</p>
    <section className="card mt-6 p-5">
      <h2 className="text-xl font-black">Reklam alanı günlük fiyatları</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {prices.map((p) => <form key={p.placement} action={saveCompanyAdPrice} className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 p-3">
          <input type="hidden" name="placement" value={p.placement}/>
          <label className="min-w-0 flex-1 text-sm font-semibold">{p.placement}<input name="price" className="input mt-1" inputMode="decimal" defaultValue={(p.pricePerDayKurus/100).toFixed(2)} required /></label>
          <button className="btn-outline">Kaydet</button>
        </form>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">Fiyatlar TL/gün olarak girilir. 0 TL, ücretsiz alan anlamına gelir.</p>
    </section>
    <section className="mt-8">
      <h2 className="text-xl font-black">Cüzdan yükleme talepleri</h2>
      <div className="mt-4 space-y-3">
        {requests.map((r) => <article key={r.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{r.companyName}</h3><p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString("tr-TR")} · Referans: {r.paymentReference}</p></div><strong className="text-xl">{money(r.amountKurus)}</strong></div>
          {r.note && <p className="mt-2 text-sm text-slate-600">{r.note}</p>}
          <p className="mt-2 text-xs font-bold">{r.status==="PENDING"?"Onay bekliyor":r.status==="APPROVED"?"Onaylandı":"Reddedildi"} {r.adminNote&&"· "+r.adminNote}</p>
          {r.status==="PENDING"&&<form action={reviewCompanyWalletTopUp} className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_auto]"><input type="hidden" name="id" value={r.id}/><input name="note" className="input" placeholder="Yönetici notu (isteğe bağlı)"/><button name="decision" value="APPROVE" className="btn-primary">Ödemeyi onayla</button><button name="decision" value="REJECT" className="btn-danger">Reddet</button></form>}
        </article>)}
        {!requests.length&&<div className="card p-8 text-center text-sm text-slate-500">Henüz cüzdan yükleme talebi yok.</div>}
      </div>
    </section>
  </main>;
}
