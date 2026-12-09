import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetim Kokpiti" };

function Metric({ label, value, detail, href, icon, tone }: {
  label: string; value: number; detail: string; href: string; icon: string; tone: "violet" | "cyan" | "blue" | "green";
}) {
  const tones = {
    violet: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
    cyan: "bg-cyan-500/15 text-cyan-300 ring-cyan-400/20",
    blue: "bg-blue-500/15 text-blue-300 ring-blue-400/20",
    green: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
  };
  return <Link href={href} className="group rounded-2xl border border-white/[.08] bg-[#101f31] p-4 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-[#14283c] sm:p-5">
    <div className="flex items-start justify-between gap-3"><div className={`grid h-11 w-11 place-items-center rounded-xl text-xl ring-1 ${tones[tone]}`}>{icon}</div><span className="text-xs text-slate-500 transition group-hover:text-cyan-300">↗</span></div>
    <p className="mt-4 text-xs font-semibold text-slate-400">{label}</p>
    <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">{value.toLocaleString("tr-TR")}</p>
    <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
  </Link>;
}

function Panel({ title, action, href, children }: { title: string; action?: string; href?: string; children: React.ReactNode }) {
  return <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#0e1c2c] shadow-lg shadow-black/10">
    <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><h2 className="font-extrabold text-slate-100">{title}</h2>{action && href && <Link href={href} className="text-xs font-bold text-cyan-300 hover:text-white">{action} →</Link>}</div>
    {children}
  </section>;
}

export default async function AdminOverview() {
  await requireAdmin();
  const since24 = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [
    pendingComplaints, pendingComments, openReports, pendingRemoval, newContacts,
    pendingClaims, pendingScams, newUsers24, newComplaints24, newComplaints7,
    totalUsers, totalCompanies, totalComplaints, approvedComplaints, resolvedComplaints,
    recentComplaints, recentLogs, pendingFirmPremium, pendingBlueTick,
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
    db.complaint.findMany({ where: { status: "PENDING", isSample: false }, orderBy: { createdAt: "asc" }, take: 7, select: { id: true, title: true, createdAt: true, company: { select: { name: true } }, category: { select: { name: true } } } }),
    db.moderationLog.findMany({ orderBy: { createdAt: "desc" }, take: 7, select: { id: true, action: true, targetType: true, targetId: true, createdAt: true, admin: { select: { name: true } } } }),
    db.firmPremiumRequest.count({ where: { status: "PENDING" } }),
    db.blueTickRequest.count({ where: { status: "PENDING" } }),
  ]);
  const queueTotal = pendingComplaints + pendingComments + openReports + pendingRemoval + newContacts + pendingClaims + pendingScams + pendingFirmPremium + pendingBlueTick;
  const resolutionRate = approvedComplaints ? Math.round((resolvedComplaints / approvedComplaints) * 100) : 0;
  const workItems = [
    { label: "Şikâyet onayı", value: pendingComplaints, href: "/admin?sekme=bekleyen" },
    { label: "Yorum onayı", value: pendingComments, href: "/admin?sekme=bekleyen" },
    { label: "İhlal bildirimi", value: openReports, href: "/admin?sekme=bildirimler" },
    { label: "Kaldırma talebi", value: pendingRemoval, href: "/admin?sekme=kaldirma" },
    { label: "Firma başvurusu", value: pendingClaims, href: "/admin?sekme=sahiplenme" },
    { label: "Güvenlik bildirimi", value: pendingScams, href: "/admin?sekme=dikkat" },
    { label: "Yeni iletişim", value: newContacts, href: "/admin?sekme=iletisim" },
    { label: "Firma paketi", value: pendingFirmPremium, href: "/admin?sekme=firmapremium" },
    { label: "Mavi tik", value: pendingBlueTick, href: "/admin?sekme=mavitik" },
  ];
  return (
    <main className="min-h-screen bg-[#071321] px-3 py-5 text-slate-100 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[10px] font-black uppercase tracking-[.24em] text-cyan-300">İFŞA · OPERASYON MERKEZİ</p><h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">Genel bakış</h1><p className="mt-1 text-sm text-slate-400">Platformun günlük durumu ve öncelikli işler tek ekranda.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/admin/istatistik" className="rounded-xl border border-white/10 bg-white/[.06] px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10">📊 İstatistikler</Link><Link href="/admin/uyeler" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/40 hover:bg-indigo-500">♙ Üye yönetimi</Link></div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Bekleyen işlemler" value={queueTotal} detail="Tüm yönetim kuyrukları" href="/admin?sekme=bekleyen" icon="◷" tone="violet" />
          <Metric label="Son 24 saat şikâyet" value={newComplaints24} detail={`Son 7 günde ${newComplaints7} yeni şikâyet`} href="/admin?sekme=tumu" icon="▤" tone="cyan" />
          <Metric label="Ortalama çözüm göstergesi" value={resolutionRate} detail={`${resolvedComplaints} / ${approvedComplaints} yayındaki şikâyet · %`} href="/sikayetler?durum=cozuldu" icon="✓" tone="green" />
          <Metric label="Son 24 saat yeni üye" value={newUsers24} detail={`Toplam ${totalUsers.toLocaleString("tr-TR")} üye`} href="/admin/uyeler" icon="♙" tone="blue" />
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.05fr_.95fr]">
          <Panel title="Operasyon kuyruğu" action="Tüm şikâyetleri aç" href="/admin?sekme=bekleyen">
            <div className="grid grid-cols-2 gap-px bg-white/[.06] sm:grid-cols-3">
              {workItems.map((item) => <Link key={item.label} href={item.href} className="flex items-center justify-between gap-2 bg-[#0e1c2c] px-4 py-4 transition hover:bg-[#14283c]"><span className="text-xs text-slate-300">{item.label}</span><span className={`min-w-8 rounded-lg px-2 py-1 text-center text-sm font-black tabular-nums ${item.value ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/10 text-emerald-300"}`}>{item.value}</span></Link>)}
            </div>
            <div className="flex items-center gap-3 border-t border-white/[.07] px-5 py-4"><span className={`h-2.5 w-2.5 rounded-full ${queueTotal ? "bg-amber-400" : "bg-emerald-400"}`}/><p className="text-xs text-slate-400">{queueTotal ? `${queueTotal} işlem kontrolünü bekliyor.` : "Bekleyen işlem görünmüyor. Her şey yolunda."}</p></div>
          </Panel>

          <Panel title="Platform özeti" action="Detaylı rapor" href="/admin?sekme=rapor">
            <div className="grid grid-cols-2 gap-3 p-4">
              {[
                ["Toplam üye", totalUsers.toLocaleString("tr-TR")],
                ["Kayıtlı firma", totalCompanies.toLocaleString("tr-TR")],
                ["Gerçek şikâyet", totalComplaints.toLocaleString("tr-TR")],
                ["Yayındaki şikâyet", approvedComplaints.toLocaleString("tr-TR")],
              ].map(([label,value])=><div key={label} className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-white tabular-nums">{value}</p></div>)}
            </div>
            <div className="border-t border-white/[.07] px-5 py-4"><div className="mb-2 flex justify-between text-xs"><span className="text-slate-400">Çözüm oranı</span><b className="text-emerald-300">%{resolutionRate}</b></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{ width: `${resolutionRate}%` }}/></div></div>
          </Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="İnceleme bekleyen şikâyetler" action="Kuyruğa git" href="/admin?sekme=bekleyen">
            {recentComplaints.length ? <div className="divide-y divide-white/[.06]">{recentComplaints.map((c)=><Link key={c.id} href="/admin?sekme=bekleyen" className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-white/[.03]"><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-200">{c.title}</p><p className="mt-1 truncate text-xs text-slate-500">{c.company.name} · {c.category.name}</p></div><span className="shrink-0 rounded-lg bg-amber-400/10 px-2 py-1 text-[10px] font-bold text-amber-300">{Math.max(0,Math.floor((Date.now()-c.createdAt.getTime())/3600000))} sa.</span></Link>)}</div> : <p className="p-6 text-sm text-slate-500">Bekleyen şikâyet yok.</p>}
          </Panel>
          <Panel title="Son yönetici işlemleri" action="İşlem geçmişi" href="/admin?sekme=kayitlar">
            {recentLogs.length ? <div className="divide-y divide-white/[.06]">{recentLogs.map((log)=><div key={log.id} className="flex items-start justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-200">{log.action.replaceAll("_"," ")}</p><p className="mt-1 truncate text-xs text-slate-500">{log.admin.name} · {log.targetType} · {log.targetId}</p></div><time className="shrink-0 text-[10px] text-slate-500">{formatDate(log.createdAt)}</time></div>)}</div> : <p className="p-6 text-sm text-slate-500">Henüz işlem kaydı yok.</p>}
          </Panel>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-4 text-[10px] text-slate-600"><span>İFŞA ŞİKAYET VAR · Yönetici çalışma alanı</span><span>Veriler canlı veritabanından okunur · Son açılışta güncellenir</span></footer>
      </div>
    </main>
  );
}
