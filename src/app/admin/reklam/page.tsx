import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import AdminAdsForm from "@/components/admin/AdminAdsForm";
import AdCampaignManager from "@/components/admin/AdCampaignManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reklam Yönetimi" };

const slots = [
  { id: "global-top", title: "Tüm sayfalar · Üst geniş banner", note: "Her sayfada başlığın hemen altında görünür. Önerilen görsel: 1600×320 (mobil uyumlu)." },
  { id: "global-bottom", title: "Tüm sayfalar · Alt geniş banner", note: "Her sayfada içerikten sonra, footer öncesinde görünür. Önerilen görsel: 1600×320." },
  { id: "home-top", title: "Ana sayfa üst banner", note: "Ana sayfanın gündem/vitrin alanından sonra büyük yatay reklam. Önerilen: 1600×320." },
  { id: "home-middle", title: "Ana sayfa içerik arası reklam", note: "Ana sayfa içerik bölümleri arasında büyük yatay reklam." },
  { id: "home-bottom", title: "Ana sayfa alt banner", note: "Ana sayfa firma alanlarından önce büyük yatay reklam." },
  { id: "home-footer", title: "Ana sayfa kapanış reklamı", note: "Ana sayfanın alt bölümünde, footer öncesinde." },
  { id: "packages-top", title: "Paketler sayfası · Üst banner", note: "Firma paketleri sayfasının en üstünde görünür." },
  { id: "packages-bottom", title: "Paketler sayfası · Alt banner", note: "Firma paketleri sayfasının alt bölümünde görünür." },
  { id: "contact-top", title: "İletişim · Üst reklam", note: "İletişim sayfası üst alanı." },
  { id: "contact-bottom", title: "İletişim · Alt reklam", note: "İletişim sayfası alt alanı." },
  { id: "help-top", title: "Yardım · Üst reklam", note: "Yardım sayfası üst alanı." },
  { id: "help-bottom", title: "Yardım · Alt reklam", note: "Yardım sayfası alt alanı." },
  { id: "legal-top", title: "Yasal sayfalar · Üst reklam", note: "Yasal içerik sayfalarının üst alanı." },
  { id: "legal-bottom", title: "Yasal sayfalar · Alt reklam", note: "Yasal içerik sayfalarının alt alanı." },
  { id: "global-left", title: "Site geneli · Sol dikey reklam", note: "Geniş masaüstünde sol kenarda 300×600 dikey pano; telefon ve tablette sayfa üstünde görünür." },
  { id: "global-right", title: "Site geneli · Sağ dikey reklam", note: "Geniş masaüstünde sağ kenarda 300×600 dikey pano; telefon ve tablette sayfa üstünde görünür." },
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
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam yönetimi</h1><p className="mt-2 text-sm text-slate-500">Reklam görselini yükle, hedef bağlantıyı ekle ve istediğin alanı yayına al. Boş alanlar da sitede görünür; reklam yüklenince görsel otomatik yerleşir.</p></div>
        <div className="flex flex-wrap gap-2"><a href="/admin/reklam/istatistik" className="btn-outline">İstatistikler</a><a href="/admin/reklam/basvurular" className="btn-outline">Başvurular</a><a href="/admin/ozet" className="btn-outline">← Kokpite dön</a></div>
      </div>
      {params.saved && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Reklam alanı kaydedildi.</p>}
      {params.error && <p className="mt-5 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">Geçersiz alan veya bağlantı. Görsel ve hedef adres https:// ile başlamalı.</p>}
      <AdminAdsForm slots={prepared} />
      <AdCampaignManager campaigns={campaigns} />
      <p className="mt-5 text-xs leading-5 text-slate-500">Reklamlar “Reklam / Sponsorlu” etiketiyle gösterilir. Bu alanlar organik şikâyet sıralamasını, firma puanlarını veya çözüm oranlarını değiştirmez. Tüm site sayfalarında ortak üst/alt banner ve yan reklamlar; ana sayfada ek vitrin alanları kullanılır. Gösterim ve tıklamalar otomatik sayılır. Yayın tarihleri geldiğinde reklam otomatik açılır, bitiş tarihi geçince kapanır.</p>
    </main>
  );
}
