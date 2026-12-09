import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetim Kokpiti" };

function Metric({ label, value, detail, href }: { label: string; value: number; detail: string; href: string }) {
  return (
    <Link href={href} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black tabular-nums text-slate-950">{value.toLocaleString("tr-TR")}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </Link>
  );
}

export default async function AdminOverview() {
  await requireAdmin();
  const since24 = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [
    pendingComplaints, pendingComments, openReports, pendingRemoval, newContacts,
    pendingClaims, pendingScams, newUsers24, newComplaints24, newComplaints7,
    totalUsers, totalCompanies, totalComplaints, approvedComplaints, resolvedComplaints,
    recentComplaints, recentLogs,
  ] = await Promise.all([
    db.complaint.count({ where: { status: "PENDING" } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.removalRequest.count({ where: { status: "PENDING" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.claimRequest.count({ where: { status: "PENDING" } }),
    db.scamReport.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { createdAt: { gte: since24 }, email: { not: "sample-anonymous@ornek.ifsasikayetvar.invalid" } } }),
    db.complaint.count({ where: { createdAt: { gte: since24 }, isSample: false } }),
    db.complaint.count({ where: { createdAt: { gte: since7 }, isSample: false } }),
    db.user.count({ where: { email: { not: "sample-anonymous@ornek.ifsasikayetvar.invalid" } } }),
    db.company.count({ where: { slug: { notIn: ["ornek-demo-e-ticaret", "ornek-demo-banka", "ornek-demo-telekom", "ornek-demo-giyim", "ornek-demo-kargo", "ornek-demo-otomotiv", "ornek-demo-mobilya", "ornek-demo-sigorta", "ornek-demo-turizm", "ornek-demo-diger"] } } }),
    db.complaint.count({ where: { isSample: false } }),
    db.complaint.count({ where: { status: "APPROVED", isSample: false } }),
    db.complaint.count({ where: { status: "APPROVED", resolved: true, isSample: false } }),
    db.complaint.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 8,
      select: { id: true, title: true, createdAt: true, company: { select: { name: true } }, category: { select: { name: true } } },
    }),
    db.moderationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, action: true, targetType: true, targetId: true, createdAt: true, admin: { select: { name: true } } },
    }),
  ]);
  const queueTotal = pendingComplaints + pendingComments + openReports + pendingRemoval + newContacts + pendingClaims + pendingScams;
  const resolutionRate = approvedComplaints ? Math.round((resolvedComplaints / approvedComplaints) * 100) : 0;
  return (
    <main className="mx-auto max-w-7xl space-y-7 px-4 py-5 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Yönetim merkezi</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Kontrol kokpiti</h1>
          <p className="mt-2 text-sm text-slate-500">Operasyon, moderasyon ve platform sağlığı tek ekranda.</p>
        </div>
        <div className="flex flex-wrap gap-2"><Link href="/admin/istatistik" className="btn-primary">📈 Gizli istatistikler</Link><Link href="/admin" className="btn-outline">← Klasik yönetim paneli</Link></div>
      </div>

      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Acil işlem kuyruğu</h2>
          <span className={queueTotal ? "rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800" : "rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800"}>{queueTotal} bekleyen işlem</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Şikayet onayı" value={pendingComplaints} detail="Yayın öncesi moderasyon" href="/admin?sekme=bekleyen" />
          <Metric label="Yorum onayı" value={pendingComments} detail="Bekleyen kullanıcı yorumları" href="/admin?sekme=bekleyen" />
          <Metric label="İhlal bildirimleri" value={openReports} detail="Açık şikayet bildirimleri" href="/admin?sekme=bildirimler" />
          <Metric label="Kaldırma talepleri" value={pendingRemoval} detail="İnceleme bekleyen başvurular" href="/admin?sekme=kaldirma" />
          <Metric label="Firma başvuruları" value={pendingClaims} detail="Firma sahiplenme talepleri" href="/admin?sekme=sahiplenme" />
          <Metric label="Dikkat bildirimleri" value={pendingScams} detail="İnceleme bekleyen bildirimler" href="/admin?sekme=dikkat" />
          <Metric label="Yeni iletişim" value={newContacts} detail="Yanıt bekleyen mesajlar" href="/admin?sekme=iletisim" />
          <Metric label="Son 24 saat üye" value={newUsers24} detail="Yeni hesap kayıtları" href="/admin?sekme=rapor" />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-extrabold">Platform özeti</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Toplam üye" value={totalUsers} detail={`Son 24 saatte +${newUsers24}`} href="/admin?sekme=rapor" />
          <Metric label="Firma sayısı" value={totalCompanies} detail="Kayıtlı firma profilleri" href="/firmalar" />
          <Metric label="Toplam şikayet" value={totalComplaints} detail={`Son 24 saatte +${newComplaints24} · 7 günde +${newComplaints7}`} href="/admin?sekme=tumu" />
          <Metric label="Çözüm oranı" value={resolutionRate} detail={`${resolvedComplaints} / ${approvedComplaints} yayındaki şikayet`} href="/sikayetler?durum=cozuldu" />
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Bekleyen şikayetler</h2><Link href="/admin?sekme=bekleyen" className="text-sm font-bold text-indigo-700">Tümünü aç →</Link></div>
          <div className="card divide-y divide-slate-100">
            {recentComplaints.length ? recentComplaints.map((c) => (
              <Link key={c.id} href="/admin?sekme=bekleyen" className="block p-4 hover:bg-slate-50">
                <p className="font-bold">{c.title}</p><p className="mt-1 text-xs text-slate-500">{c.company.name} · {c.category.name} · {formatDate(c.createdAt)}</p><p className="mt-1 text-xs font-semibold text-amber-700">Bekleme süresi: {Math.max(0, Math.floor((Date.now() - c.createdAt.getTime()) / 3600000))} saat</p>
              </Link>
            )) : <p className="p-5 text-sm text-slate-500">Bekleyen şikayet yok. 🎉</p>}
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Son moderasyon işlemleri</h2><Link href="/admin?sekme=kayitlar" className="text-sm font-bold text-indigo-700">İşlem kayıtları →</Link></div>
          <div className="card divide-y divide-slate-100">
            {recentLogs.length ? recentLogs.map((log) => (
              <div key={log.id} className="p-4">
                <p className="font-semibold">{log.action} <span className="font-normal text-slate-500">· {log.targetType}</span></p>
                <p className="mt-1 text-xs text-slate-500">{log.admin.name} · {formatDate(log.createdAt)} · {log.targetId}</p>
              </div>
            )) : <p className="p-5 text-sm text-slate-500">Henüz moderasyon kaydı yok.</p>}
          </div>
        </div>
      </section>
      <p className="mt-6 text-xs text-slate-400">Bu ekran mevcut verileri salt okunur gösterir; hiçbir şikayeti otomatik silmez, gizlemez veya sıralamadan çıkarmaz.</p>
    </main>
  );
}
