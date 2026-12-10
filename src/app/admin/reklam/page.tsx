import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import AdminAdsForm from "@/components/admin/AdminAdsForm";
import AdCampaignManager from "@/components/admin/AdCampaignManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reklam Yönetimi" };

const slots = [
  { id: "global-left", title: "Ana sayfa · Sol yan reklam", note: "Yalnızca ana sayfada, geniş masaüstü ekranlarda görünür." },
  { id: "global-right", title: "Ana sayfa · Sağ yan reklam", note: "Yalnızca ana sayfada, geniş masaüstü ekranlarda görünür." },
  { id: "home-top", title: "Ana sayfa · Üst reklam", note: "Ana sayfanın üst içerik bölümünde." },
  { id: "home-middle", title: "Ana sayfa · Orta reklam", note: "Ana sayfa içeriklerinin arasında." },
  { id: "home-bottom", title: "Ana sayfa · Alt reklam", note: "Ana sayfanın alt içerik bölümünde." },
  { id: "packages-top", title: "Paketler · Üst reklam", note: "Paketler sayfasının üst bölümünde." },
  { id: "packages-bottom", title: "Paketler · Alt reklam", note: "Paketler sayfasının alt bölümünde." },
  { id: "contact-bottom", title: "İletişim · Tek reklam alanı", note: "İletişim sayfasında yalnızca bir reklam alanı." },
  { id: "help-bottom", title: "Yardım · Tek reklam alanı", note: "Yardım sayfasında yalnızca bir reklam alanı." },
  { id: "legal-bottom", title: "Yasal sayfalar · Tek reklam alanı", note: "Yasal sayfalarda yalnızca bir reklam alanı." },
];

export default async function AdminAds({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const rows = await db.setting.findMany({ where: { key: { in: [...slots.map(s => `ad:${s.id}`), "ad:campaigns"] } } });
  const values = new Map(rows.map(r => [r.key, r.value]));
  let campaigns: {id:string;slot:string;title:string;mediaType:string;priority:number;startAt:string|null;endAt:string|null;enabled:boolean}[]=[]; try { campaigns=JSON.parse(values.get("ad:campaigns")||"[]"); if(!Array.isArray(campaigns)) campaigns=[]; } catch {}
  const prepared = slots.map(slot => { let data: {title?:string;imageUrl?:string;videoUrl?:string;targetUrl?:string;mediaType?:string;frameColor?:string;frameStyle?:string;animation?:string;enabled?:boolean;startAt?:string|null;endAt?:string|null} = {}; try { data=JSON.parse(values.get(`ad:${slot.id}`)||"{}"); } catch {} return {...slot,data}; });
  return (
    <main className="mx-auto max-w-6xl px-4 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam yönetimi</h1><p className="mt-2 text-sm text-slate-500">Reklam görselini yükle, hedef bağlantıyı ekle ve istediğin alanı yayına al. Görseli yüklemek tek başına yayına almaz: “Bu reklamı yayınla” kutusunu işaretleyip kaydetmelisin. Pasif alanlar reklam vermeye yönlendiren yer tutucuyu gösterir.</p></div>
        <div className="flex flex-wrap gap-2"><a href="/admin/reklam/istatistik" className="btn-outline">İstatistikler</a><a href="/admin/reklam/basvurular" className="btn-outline">Başvurular</a><a href="/admin/ozet" className="btn-outline">← Kokpite dön</a></div>
      </div>
      {params.saved && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Reklam alanı kaydedildi.</p>}
      {params.error && <p className="mt-5 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">Geçersiz alan veya bağlantı. Görsel ve hedef adres https:// ile başlamalı.</p>}
      <AdminAdsForm slots={prepared} />
      <AdCampaignManager campaigns={campaigns} />
      <p className="mt-5 text-xs leading-5 text-slate-500">Reklamlar “Reklam / Sponsorlu” etiketiyle gösterilir. Bu alanlar organik şikâyet sıralamasını, firma puanlarını veya çözüm oranlarını değiştirmez. Yan reklamlar yalnızca ana sayfada masaüstünde görünür; bilgi sayfalarında tek reklam alanı bulunur. Gösterim ve tıklamalar otomatik sayılır. Yayın tarihleri geldiğinde reklam otomatik açılır, bitiş tarihi geçince kapanır.</p>
    </main>
  );
}
