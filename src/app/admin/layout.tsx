import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import AdminMobileNav from "@/components/admin/AdminMobileNav";

export const dynamic = "force-dynamic";

const groups = [
  { title: "01 · KONTROL MERKEZİ", items: [["▦","Genel bakış","/admin/ozet"]] },
  { title: "02 · İÇERİK MERKEZİ", items: [["◉","Şikâyet onay kuyruğu","/admin?sekme=bekleyen"],["▤","Tüm şikâyetler","/admin?sekme=tumu"],["⚑","Bildirimler ve itirazlar","/admin?sekme=bildirimler"],["⊖","Kaldırma talepleri","/admin?sekme=kaldirma"],["⚠","Dikkat ve güvenlik","/admin?sekme=dikkat"],["📺","TV ve film yönetimi","/admin/tv"]] },
  { title: "03 · ÜYE VE FİRMA MERKEZİ", items: [["♙","Üyeler ve e-posta","/admin/uyeler"],["◷","Ziyaret süresi analizi","/admin/ziyaret-analiz"],["▣","Firma hesapları","/admin/firmalar"],["◇","Firma başvuruları","/admin?sekme=sahiplenme"],["✓","Mavi tik başvuruları","/admin?sekme=mavitik"]] },
  { title: "04 · TİCARET VE REKLAM MERKEZİ", items: [["₺","Cüzdan ve ödemeler","/admin/cuzdan"],["✧","Firma paketleri","/admin?sekme=firmapremium"],["▧","Reklam yönetimi","/admin/reklam"],["▥","Reklam istatistikleri","/admin/reklam/istatistik"],["✉","Reklam başvuruları","/admin/reklam/basvurular"],["▣","Firma reklam talepleri","/admin/reklam/firma-basvurulari"],["✦","Şikâyet tanıtımı","/admin?sekme=tanitim"]] },
  { title: "05 · İLETİŞİM VE SİSTEM MERKEZİ", items: [["✉","Gelen mesajlar","/admin?sekme=iletisim"],["↗","Firma e-posta kayıtları","/admin?sekme=firmaeposta"],["◉","Toplu duyurular","/admin?sekme=duyuru"],["♡","Öncelikli destek","/admin?sekme=destek"],["≡","İşlem geçmişi","/admin?sekme=kayitlar"],["⌁","Günlük sistem raporu","/admin?sekme=rapor"],["▧","Örnek içerik yönetimi","/admin?sekme=ornekler"]] }
] as const;

function Brand() { return <Link href="/" className="flex items-center gap-3 px-5 py-5"><img src="/logo.svg" alt="İFŞA" className="h-11 w-11 rounded-2xl bg-white object-contain p-1"/><span><b className="block text-sm font-black tracking-wide text-white">İFŞA ŞİKAYET VAR</b><small className="text-[10px] font-bold uppercase tracking-[.2em] text-indigo-300">Yönetim merkezi</small></span></Link>; }

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <div className="min-h-screen bg-[#f4f6fb] text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col bg-[#10172a] shadow-2xl lg:flex">
      <Brand/>
      <div className="mx-5 mb-4 rounded-2xl border border-white/10 bg-white/[.06] px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">Yönetici oturumu</p><p className="mt-1 text-sm font-bold text-white">Yönetim paneli aktif</p></div>
      <p className="px-5 text-xs leading-5 text-slate-400">Bütün yönetim işlemlerine tek menüden ulaşabilirsin.</p>
      <div className="mt-auto border-t border-white/10 p-4"><p className="text-center text-[10px] text-slate-500">İFŞA · Yönetim</p></div>
    </aside>
    <div className="lg:pl-[272px]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-7">
          <div className="flex items-center gap-3"><div className="lg:hidden"><Link href="/" aria-label="İFŞA ana sayfa" className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><img src="/logo.svg" alt="İFŞA ana sayfa" className="h-10 w-10 rounded-xl bg-slate-50 p-1"/></Link></div><div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-indigo-600">İFŞA / OPERASYON</p><h1 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">Yönetim çalışma alanı</h1></div></div>
          <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700 sm:inline-flex">● Sistem erişimi aktif</span>
        </div>
      </header>
      <main className="min-h-[calc(100vh-76px)] px-0 py-5 sm:py-7">{children}</main>
      <footer className="border-t border-slate-200 bg-white px-5 py-4 pb-24 text-center text-[11px] text-slate-400 lg:pb-4">İFŞA ŞİKAYET VAR · Güvenli yönetim alanı</footer>
    </div>
    <AdminMobileNav groups={groups}/>
  </div>;
}
