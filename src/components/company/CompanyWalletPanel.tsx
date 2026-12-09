import { requestCompanyWalletTopUp } from "@/app/actions/company-wallet";
import type { WalletSummary } from "@/lib/company-wallet";

const money = (n: number) => (n / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

export default function CompanyWalletPanel({ wallet, ok, error }: { wallet: WalletSummary; ok?: string; error?: string }) {
  return <section className="card mt-6 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Firma cüzdanı</p><h2 className="mt-1 text-xl font-black">Reklam bakiyesi</h2></div><strong className="text-2xl font-black text-emerald-700">{money(wallet.balanceKurus)}</strong></div>
    {ok&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Yükleme talebiniz alındı. Yönetici ödeme kontrolünden sonra bakiye eklenecek.</p>}
    {error&&<p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    <form action={requestCompanyWalletTopUp} className="mt-4 grid gap-3 md:grid-cols-2">
      <label className="text-sm font-semibold">Yükleme tutarı (TL)<input name="amount" type="number" min="100" max="1000000" step="0.01" className="input mt-1" placeholder="Örn. 1000" required/></label>
      <label className="text-sm font-semibold">Ödeme / dekont referansı<input name="paymentReference" maxLength={100} className="input mt-1" placeholder="Banka işlem no veya dekont no" required/></label>
      <label className="text-sm font-semibold md:col-span-2">Not (isteğe bağlı)<input name="note" maxLength={300} className="input mt-1" placeholder="Ödeme açıklaması"/></label>
      <button className="btn-primary md:col-span-2">Bakiye yükleme talebi gönder</button>
    </form>
    <p className="mt-2 text-xs text-slate-500">Bakiye, ödeme yönetici tarafından doğrulandıktan sonra eklenir. Bu form ödeme almaz; yalnızca ödeme bildirimi oluşturur.</p>
    <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="font-bold">Son cüzdan hareketleri</h3><div className="mt-2 divide-y divide-slate-100">{wallet.transactions.map((t)=><div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><div><p className="font-semibold">{t.description}</p><p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleString("tr-TR")}</p></div><strong className={t.amountKurus<0?"text-rose-700":"text-emerald-700"}>{t.amountKurus>0?"+":""}{money(t.amountKurus)}</strong></div>)}{!wallet.transactions.length&&<p className="py-3 text-sm text-slate-500">Henüz cüzdan hareketi yok.</p>}</div></div>
  </section>;
}
