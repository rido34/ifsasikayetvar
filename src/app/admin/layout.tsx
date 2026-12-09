import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import AdminMobileNav from "@/components/admin/AdminMobileNav";

export const dynamic = "force-dynamic";

const groups = [
  {
    title: "GENEL BAKIŞ",
    items: [
      { href: "/admin/ozet", label: "Kontrol kokpiti", icon: "▦", detail: "Platform özeti" },
      { href: "/admin?sekme=rapor", label: "Günlük rapor", icon: "◷", detail: "Trafik ve performans" },
    ],
  },
  {
    title: "MODERASYON",
    items: [
      { href: "/admin?sekme=bekleyen", label: "Onay bekleyen", icon: "◉", detail: "Şikâyet ve yorumlar" },
      { href: "/admin?sekme=bildirimler", label: "Bildirimler", icon: "⚑", detail: "İhlal bildirimleri" },
      { href: "/admin?sekme=kaldirma", label: "Kaldırma talepleri", icon: "⊖", detail: "İçerik incelemeleri" },
      { href: "/admin?sekme=dikkat", label: "Dikkat listesi", icon: "⚠", detail: "Şüpheli kayıtlar" },
      { href: "/admin?sekme=tumu", label: "Tüm şikâyetler", icon: "☷", detail: "Şikâyet arşivi" },
      { href: "/admin?sekme=kayitlar", label: "İşlem kayıtları", icon: "≡", detail: "Yönetici hareketleri" },
    ],
  },
  {
    title: "ÜYE VE FİRMA",
    items: [
      { href: "/admin/uyeler", label: "Üye yönetimi", icon: "♙", detail: "Üye arama ve hesap inceleme" },
      { href: "/admin/firmalar", label: "Firma yönetimi", icon: "▣", detail: "Firma profilleri ve performans" },
      { href: "/admin/cuzdan", label: "Firma cüzdanları", icon: "₺", detail: "Bakiye, ödeme onayı ve reklam fiyatları" },
      { href: "/admin?sekme=sahiplenme", label: "Firma başvuruları", icon: "◇", detail: "Firma sahiplenme" },
      { href: "/admin?sekme=firmapremium", label: "Firma paketleri", icon: "✧", detail: "Paket ve abonelikler" },
      { href: "/admin?sekme=mavitik", label: "Mavi tik", icon: "✓", detail: "Doğrulama başvuruları" },
      { href: "/admin?sekme=destek", label: "Öncelikli destek", icon: "♡", detail: "Destek talepleri" },
    ],
  },
  {
    title: "İLETİŞİM VE YAYIN",
    items: [
      { href: "/admin?sekme=iletisim", label: "İletişim mesajları", icon: "✉", detail: "Gelen kutusu" },
      { href: "/admin?sekme=firmaeposta", label: "Firma e-postaları", icon: "↗", detail: "Gönderim kayıtları" },
      { href: "/admin?sekme=duyuru", label: "Toplu duyuru", icon: "▤", detail: "Üyelere duyurular" },
      { href: "/admin/reklam", label: "Reklam yönetimi", icon: "▣", detail: "Banner ve sponsorlu alanlar" },
      { href: "/admin/reklam/istatistik", label: "Reklam istatistikleri", icon: "▥", detail: "Gösterim, tıklama ve performans" },
      { href: "/admin/reklam/basvurular", label: "Reklam başvuruları", icon: "✉", detail: "Reklam veren onay kuyruğu" },
      { href: "/admin/reklam/firma-basvurulari", label: "Firma reklam talepleri", icon: "▣", detail: "Yüklenen reklamları incele ve onayla" },
      { href: "/tv", label: "İFŞA TV önizleme", icon: "▶", detail: "Yayın merkezini görüntüle" },
      { href: "/gundem", label: "Otomatik gündem", icon: "◉", detail: "Kaynaklı resmî duyurular ve haberler" },
    ],
  },
];

function BrandMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" alt="İFŞA Şikayetvar" width={44} height={44} className="h-10 w-10 rounded-xl object-contain" />;
}

function Navigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav className={mobile ? "flex gap-2 overflow-x-auto px-4 pb-3" : "space-y-6 px-3 py-5"}>
      {groups.map((group) => (
        <div key={group.title} className={mobile ? "flex shrink-0 items-center gap-2" : ""}>
          {!mobile && <p className="mb-2 px-3 text-[10px] font-extrabold tracking-[0.16em] text-slate-400">{group.title}</p>}
          <div className={mobile ? "flex gap-2" : "space-y-1"}>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                title={item.detail}
                className={mobile
                  ? "inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm"
                  : "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"}
              >
                <span className={mobile ? "text-indigo-600" : "flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-base text-slate-600 transition group-hover:bg-indigo-100 group-hover:text-indigo-700"} aria-hidden>
                  {item.icon}
                </span>
                <span className="whitespace-nowrap">{item.label}</span>
                {!mobile && <span className="ml-auto text-[10px] text-slate-300 transition group-hover:text-indigo-400">›</span>}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-slate-200 bg-white lg:flex">
        <Link href="/admin/ozet" className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <BrandMark />
          <span className="min-w-0">
            <span className="block text-sm font-black tracking-tight text-slate-950">İFŞA ŞİKAYET VAR</span>
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Yönetim merkezi</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">
          <Navigation />
        </div>
        <div className="border-t border-slate-100 p-4">
          <Link href="/" target="_blank" className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3 text-xs font-bold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700">
            <span>Siteyi görüntüle</span><span aria-hidden>↗</span>
          </Link>
          <p className="mt-3 px-1 text-[10px] text-slate-400">Güvenli yönetici alanı</p>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="flex min-h-[68px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="lg:hidden"><BrandMark /></div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-indigo-600">ADMINISTRATION</p>
                <p className="text-sm font-extrabold text-slate-900">Yönetim çalışma alanı</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Sistem erişimi aktif
              </span>

            </div>
          </div>

        </header>
        <main className="min-h-[calc(100vh-68px)] px-0 py-5 sm:py-7">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white px-5 py-4 pb-24 text-center text-[11px] text-slate-400 lg:pb-4">
          İFŞA ŞİKAYET VAR · Yönetim paneli
        </footer>
      </div>
      <AdminMobileNav />
    </div>
  );
}
