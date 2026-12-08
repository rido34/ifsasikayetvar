import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { saveAdSlot } from "@/app/actions/ads";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reklam Yönetimi" };

const slots = [
  { id: "home-top", title: "Ana sayfa üst banner", note: "Gündem alanının altında geniş reklam" },
  { id: "home-middle", title: "İçerik arası sponsorlu alan", note: "İFŞA TV ve içerik bölümleri arasında" },
  { id: "home-bottom", title: "Ana sayfa alt banner", note: "Kategoriler ve firma alanlarının öncesinde" },
];

export default async function AdminAds({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const rows = await db.setting.findMany({ where: { key: { in: slots.map(s => `ad:${s.id}`) } } });
  const values = new Map(rows.map(r => [r.key, r.value]));
  return (
    <main className="mx-auto max-w-6xl px-4 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam yönetimi</h1><p className="mt-2 text-sm text-slate-500">Sponsorlu banner alanlarını buradan yönet. Değişiklikler ana sayfada yayınlanır.</p></div>
        <a href="/admin/ozet" className="btn-outline">← Kokpite dön</a>
      </div>
      {params.saved && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Reklam alanı kaydedildi.</p>}
      {params.error && <p className="mt-5 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">Geçersiz alan veya bağlantı. Görsel ve hedef adres https:// ile başlamalı.</p>}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {slots.map(slot => {
          let data: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean } = {};
          try { data = JSON.parse(values.get(`ad:${slot.id}`) || "{}"); } catch {}
          return (
            <form key={slot.id} action={saveAdSlot} className="card space-y-3 p-5">
              <input type="hidden" name="slot" value={slot.id} />
              <div><h2 className="font-extrabold">{slot.title}</h2><p className="mt-1 text-xs text-slate-500">{slot.note}</p></div>
              <label className="block text-sm font-semibold">Reklam başlığı<input className="input mt-1" name="title" maxLength={80} defaultValue={data.title || ""} placeholder="Örn. Sponsorlu içerik" /></label>
              <label className="block text-sm font-semibold">Görsel adresi (HTTPS)<input className="input mt-1" name="imageUrl" type="url" defaultValue={data.imageUrl || ""} placeholder="https://..." /></label>
              <label className="block text-sm font-semibold">Tıklanınca açılacak adres<input className="input mt-1" name="targetUrl" type="url" defaultValue={data.targetUrl || ""} placeholder="https://..." /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={!!data.enabled} /> Reklamı yayınla</label>
              <button className="btn-primary w-full">Kaydet</button>
            </form>
          );
        })}
      </div>
      <p className="mt-5 text-xs leading-5 text-slate-500">Reklamlar “Reklam / Sponsorlu” etiketiyle gösterilir. Bu alanlar organik şikâyet sıralamasını, firma puanlarını veya çözüm oranlarını değiştirmez. Gösterim/tıklama raporu için ayrıca analitik altyapısı gerekir.</p>
    </main>
  );
}
