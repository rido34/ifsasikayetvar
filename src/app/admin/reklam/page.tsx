import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import AdminAdsForm from "@/components/admin/AdminAdsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reklam Yönetimi" };

const slots = [
  { id: "home-top", title: "Ana sayfa üst banner", note: "Gündem alanının altında büyük yatay banner · önerilen 1200×300" },
  { id: "home-middle", title: "İçerik arası sponsorlu alan", note: "İFŞA TV ve içerik bölümleri arasında" },
  { id: "home-bottom", title: "Ana sayfa alt banner", note: "Kategoriler ve firma alanlarının öncesinde" },
  { id: "home-footer", title: "Ana sayfa kapanış reklamı", note: "Ana sayfanın alt bölümünde, footer öncesinde · önerilen 1200×300" },
  { id: "global-top", title: "Tüm sayfalar · Üst geniş banner", note: "Her sayfada başlığın hemen altında görünür · önerilen 1200×300" },
  { id: "global-bottom", title: "Tüm sayfalar · Alt geniş banner", note: "Her sayfada içerik bitiminde görünür · önerilen 1200×300" },
  { id: "global-left", title: "Site geneli · Sol dikey reklam", note: "Masaüstünde sol dikey pano, telefonda reklam şeridi · önerilen görsel: 300×600" },
  { id: "global-right", title: "Site geneli · Sağ dikey reklam", note: "Masaüstünde sağ dikey pano, telefonda reklam şeridi · önerilen görsel: 300×600" },
  ...(["contact","help","legal","packages"] as const).flatMap(page => [
    { id: `${page}-top`, title: `${page === "contact" ? "İletişim" : page === "help" ? "Yardım" : page === "legal" ? "Yasal" : "Paketler"} · Üst banner`, note: "Sayfanın ana içeriğinden önce; masaüstü ve mobil uyumlu" },
    { id: `${page}-bottom`, title: `${page === "contact" ? "İletişim" : page === "help" ? "Yardım" : page === "legal" ? "Yasal" : "Paketler"} · Alt banner`, note: "Sayfa içeriğinin sonunda; mobilde içerik akışına uyumlu" },
  ]),
];

export default async function AdminAds({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const rows = await db.setting.findMany({ where: { key: { in: slots.map(s => `ad:${s.id}`) } } });
  const values = new Map(rows.map(r => [r.key, r.value]));
  const prepared = slots.map(slot => { let data: {title?:string;imageUrl?:string;targetUrl?:string;enabled?:boolean} = {}; try { data=JSON.parse(values.get(`ad:${slot.id}`)||"{}"); } catch {} return {...slot,data}; });
  return (
    <main className="mx-auto max-w-6xl px-4 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam yönetimi</h1><p className="mt-2 text-sm text-slate-500">Reklam görselini yükle, hedef bağlantıyı ekle ve istediğin alanı yayına al. Değişiklikler seçilen sayfanın reklam alanında görünür.</p></div>
        <a href="/admin/ozet" className="btn-outline">← Kokpite dön</a>
      </div>
      {params.saved && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Reklam alanı kaydedildi.</p>}
      {params.error && <p className="mt-5 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">Geçersiz alan veya bağlantı. Görsel ve hedef adres https:// ile başlamalı.</p>}
      <AdminAdsForm slots={prepared} />
      <p className="mt-5 text-xs leading-5 text-slate-500">Reklamlar “Reklam / Sponsorlu” etiketiyle gösterilir. Bu alanlar organik şikâyet sıralamasını, firma puanlarını veya çözüm oranlarını değiştirmez. Gösterim/tıklama raporu için ayrıca analitik altyapısı gerekir.</p>
    </main>
  );
}
