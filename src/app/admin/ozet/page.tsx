import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "İFŞA Operasyon Merkezi" };

function Metric({ label, value, detail, icon, tone, href }: {
  label: string; value: string | number; detail: string; icon: string; tone: string; href: string;
}) {
  return <Link href={href} className="group min-w-0 rounded-xl border border-white/[.08] bg-[#102235] p-4 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-cyan-300/30">
    <div className="flex items-center gap-3"><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl ring-1 ${tone}`}>{icon}</span><div className="min-w-0"><p className="truncate text-[11px] text-slate-400">{label}</p><p className="mt-0.5 text-2xl font-black text-white tabular-nums">{value}</p></div></div>
    <p className="mt-3 text-[10px] text-slate-500">{detail}</p>
  </Link>;
}

function Panel({ title, action, href, children }: { title: string; action?: string; href?: string; children: React.ReactNode }) {
  return <section className="min-w-0 overflow-hidden rounded-xl border border-white/[.08] bg-[#0e1d2d] shadow-xl shadow-black/10">
    <div className="flex items-center justify-between gap-3 border-b border-white/[.07] px-4 py-3"><h2 className="text-sm font-extrabold text-slate-100">{title}</h2>{action && href && <Link href={href} className="shrink-0 text-[10px] font-bold text-cyan-300 hover:text-white">{action} →</Link>}</div>
    {children}
  </section>;
}

function makeLine(values: number[], width = 620, height = 190) {
  const max = Math.max(1, ...values);
  return values.map((v, i) => `${i === 0 ? "M" : "L"} ${(i * width / Math.max(1, values.length - 1)).toFixed(1)} ${(height - 12 - (v / max) * (height - 28)).toFixed(1)}`).join(" ");
}

export default async function AdminOverview() {
  await requireAdmin();
  const now = new Date();
  const since14 = new Date(now.getTime() - 13 * 86400000);
  const since24 = new Date(now.getTime() - 86400000);
  const [pendingComplaints, pendingComments, openReports, pendingRemoval, newContacts, pendingClaims, pendingScams,
    pendingFirmPremium, pendingBlueTick, newUsers24, newComplaints24, totalUsers, totalCompanies, totalComplaints,
    approvedComplaints, resolvedComplaints, chartComplaints, recentComplaints, recentLogs] = await Promise.all([
    db.complaint.count({ where: { status: "PENDING", isSample: false } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.removalRequest.count({ where: { status: "PENDING" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.claimRequest.count({ where: { status: "PENDING" } }),
    db.scamReport.count({ where: { status: "PENDING" } }),
    db.firmPremiumRequest.count({ where: { status: "PENDING" } }),
    db.blueTickRequest.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { createdAt: { gte: since24 }, email: { not: "sample-anonymous@ornek.ifsasikayetvar.invalid" } } }),
    db.complaint.count({ where: { createdAt: { gte: since24 }, isSample: false } }),
    db.user.count({ where: { email: { not: "sample-anonymous@ornek.ifsasikayetvar.invalid" } } }),
    db.company.count({ where: { slug: { notIn: ["ornek-demo-e-ticaret","ornek-demo-banka","ornek-demo-telekom","ornek-demo-giyim","ornek-demo-kargo","ornek-demo-otomotiv","ornek-demo-mobilya","ornek-demo-sigorta","ornek-demo-turizm","ornek-demo-diger"] } } }),
    db.complaint.count({ where: { isSample: false } }),
    db.complaint.count({ where: { status: "APPROVED", isSample: false } }),
    db.complaint.count({ where: { status: "APPROVED", resolved: true, isSample: false } }),
    db.complaint.findMany({ where: { isSample: false, OR: [{ createdAt: { gte: since14 } }, { resolvedAt: { gte: since14 } }] }, select: { createdAt: true, resolvedAt: true, resolved: true } }),
    db.complaint.findMany({ where: { status: "PENDING", isSample: false }, orderBy: { createdAt: "asc" }, take: 6, select: { id: true, title: true, createdAt: true, company: { select: { name: true } }, category: { select: { name: true } } } }),
    db.moderationLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, action: true, targetType: true, targetId: true, createdAt: true, admin: { select: { name: true } } } }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since14);
    d.setDate(d.getDate() + i);
    return d;
  });
  const created = days.map(d => chartComplaints.filter(c => c.createdAt.toDateString() === d.toDateString()).length);
  const resolved = days.map(d => chartComplaints.filter(c => c.resolved && c.resolvedAt && c.resolvedAt.toDateString() === d.toDateString()).length);
  const queueItems = [
    ["Şikâyet onayı", pendingComplaints, "/admin?sekme=bekleyen"],
    ["Yorum onayı", pendingComments, "/admin?sekme=bekleyen"],
    ["İhlal bildirimi", openReports, "/admin?sekme=bildirimler"],
    ["Kaldırma talebi", pendingRemoval, "/admin?sekme=kaldirma"],
    ["Firma başvurusu", pendingClaims, "/admin?sekme=sahiplenme"],
    ["Güvenlik bildirimi", pendingScams, "/admin?sekme=dikkat"],
    ["İletişim mesajı", newContacts, "/admin?sekme=iletisim"],
    ["Firma paketi", pendingFirmPremium, "/admin?sekme=firmapremium"],
    ["Mavi tik", pendingBlueTick, "/admin?sekme=mavitik"],
  ];
  const queueTotal = queueItems.reduce((sum, item) => sum + Number(item[1]), 0);
  const resolutionRate = approvedComplaints ? Math.round(resolvedComplaints / approvedComplaints * 100) : 0;

  return <main className="min-h-screen bg-[#061321] px-3 py-4 text-slate-100 sm:px-5 sm:py-6">
    <div className="mx-auto max-w-[1600px] space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-[10px] font-black uppercase tracking-[.24em] text-cyan-300">İFŞA · OPERASYON MERKEZİ</p><h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Operasyon genel bakışı</h1><p className="mt-1 text-xs text-slate-500">Yönetim verileri tek ekranda.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/admin/uyeler" className="rounded-lg border border-white/10 bg-white/[.06] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10">♙ Üyeler</Link><Link href="/admin" className="rounded-lg border border-white/10 bg-white/[.06] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10">Yönetim işlemleri ↗</Link></div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Bekleyen işlemler" value={queueTotal} detail="İnceleme ve yanıt bekleyenler" icon="◷" tone="bg-violet-500/15 text-violet-300 ring-violet-400/20" href="/admin?sekme=bekleyen"/>
        <Metric label="Son 24 saatte şikâyet" value={newComplaints24} detail="Son 24 saatte gelen gerçek şikâyetler" icon="⌁" tone="bg-cyan-500/15 text-cyan-300 ring-cyan-400/20" href="/admin?sekme=tumu"/>
        <Metric label="Çözüm oranı" value={`%${resolutionRate}`} detail={`${resolvedComplaints} / ${approvedComplaints} yayındaki şikâyet`} icon="✓" tone="bg-emerald-500/15 text-emerald-300 ring-emerald-400/20" href="/sikayetler?durum=cozuldu"/>
        <Metric label="Toplam üye" value={totalUsers.toLocaleString("tr-TR")} detail={`Son 24 saatte +${newUsers24} yeni üye`} icon="♙" tone="bg-blue-500/15 text-blue-300 ring-blue-400/20" href="/admin/uyeler"/>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.12fr_.88fr]">
        <Panel title="Son 14 gün · Şikâyet hareketi">
          <div className="p-3 sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-slate-500">Günlük gelen ve çözülen şikâyetler</span><span className="text-[10px] text-slate-500">Canlı veritabanı</span></div>
            <svg viewBox="0 0 620 210" role="img" aria-label="Son 14 gün şikâyet hareket grafiği" className="h-auto w-full overflow-visible">
              {[45,90,135,180].map(y=><line key={y} x1="0" x2="620" y1={y} y2={y} stroke="rgba(148,163,184,.12)" strokeDasharray="4 6"/>)}
              <path d={`${makeLine(created)} L 620 198 L 0 198 Z`} fill="rgba(34,211,238,.12)"/>
              <path d={makeLine(created)} fill="none" stroke="#38c9df" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d={makeLine(resolved)} fill="none" stroke="#9b78ed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-[10px] text-slate-400"><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-cyan-400"/> Gelen şikâyet</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-violet-400"/> Çözülen şikâyet</span><span className="ml-auto">{days[0].toLocaleDateString("tr-TR",{day:"2-digit",month:"short"})} – {days[13].toLocaleDateString("tr-TR",{day:"2-digit",month:"short"})}</span></div>
          </div>
        </Panel>

        <Panel title="Son yönetici işlemleri" action="Tümünü gör" href="/admin?sekme=kayitlar">
          {recentLogs.length ? <div className="divide-y divide-white/[.06]">{recentLogs.map(log=><div key={log.id} className="flex items-center gap-3 px-4 py-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-500/15 text-indigo-300">↗</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-200">{log.action.replaceAll("_"," ")}</p><p className="truncate text-[10px] text-slate-500">{log.admin.name} · {log.targetType}</p></div><time className="shrink-0 text-[9px] text-slate-500">{formatDate(log.createdAt)}</time></div>)}</div> : <p className="p-5 text-xs text-slate-500">Henüz yönetici işlem kaydı yok.</p>}
          <div className="border-t border-white/[.07] px-4 py-3"><p className="text-[10px] text-slate-500">Bu alan gerçek yönetici işlem kayıtlarını gösterir; otomasyon başarısı uydurulmaz.</p></div>
        </Panel>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.12fr_.88fr]">
        <Panel title="İşlem kuyruğu" action="Yönetim merkezini aç" href="/admin">
          <div className="grid grid-cols-1 divide-y divide-white/[.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="divide-y divide-white/[.06]">{queueItems.slice(0,5).map(([label,count,href])=><Link key={String(label)} href={String(href)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[.03]"><span className="text-xs text-slate-300">{String(label)}</span><b className={`rounded-md px-2 py-1 text-xs tabular-nums ${Number(count) ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/10 text-emerald-300"}`}>{String(count)}</b></Link>)}</div>
            <div className="divide-y divide-white/[.06]">{queueItems.slice(5).map(([label,count,href])=><Link key={String(label)} href={String(href)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[.03]"><span className="text-xs text-slate-300">{String(label)}</span><b className={`rounded-md px-2 py-1 text-xs tabular-nums ${Number(count) ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/10 text-emerald-300"}`}>{String(count)}</b></Link>)}</div>
          </div>
        </Panel>
        <Panel title="Platform özeti" action="Üye yönetimi" href="/admin/uyeler">
          <div className="grid grid-cols-2 gap-px bg-white/[.06]">
            {[[ "Toplam üye", totalUsers ],[ "Kayıtlı firma", totalCompanies ],[ "Gerçek şikâyet", totalComplaints ],[ "Yayındaki şikâyet", approvedComplaints ]].map(([label,value])=><div key={String(label)} className="bg-[#0e1d2d] p-4"><p className="text-[10px] text-slate-500">{String(label)}</p><p className="mt-1 text-xl font-black text-white tabular-nums">{Number(value).toLocaleString("tr-TR")}</p></div>)}
          </div>
          <div className="border-t border-white/[.07] px-4 py-3"><div className="mb-2 flex justify-between text-[10px]"><span className="text-slate-400">Çözüm oranı</span><b className="text-emerald-300">%{resolutionRate}</b></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{width:`${resolutionRate}%`}}/></div></div>
        </Panel>
      </section>

      <Panel title="Bekleyen işler · Son şikâyetler" action="Tüm şikâyetleri aç" href="/admin?sekme=bekleyen">
        {recentComplaints.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-white/[.03] text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-3">Şikâyet</th><th className="px-4 py-3">Firma</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Bekleme</th><th className="px-4 py-3">Durum</th></tr></thead><tbody className="divide-y divide-white/[.06]">{recentComplaints.map(c=><tr key={c.id} className="hover:bg-white/[.025]"><td className="max-w-[260px] truncate px-4 py-3 font-semibold text-slate-200">{c.title}</td><td className="px-4 py-3 text-slate-400">{c.company.name}</td><td className="px-4 py-3 text-slate-400">{c.category.name}</td><td className="px-4 py-3 text-slate-400">{Math.max(0,Math.floor((now.getTime()-c.createdAt.getTime())/3600000))} sa.</td><td className="px-4 py-3"><span className="rounded-md bg-amber-400/10 px-2 py-1 text-[10px] font-bold text-amber-300">İnceleme bekliyor</span></td></tr>)}</tbody></table></div> : <p className="p-5 text-xs text-slate-500">Bekleyen şikâyet yok.</p>}
      </Panel>

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-4 text-[9px] text-slate-600"><span>İFŞA ŞİKAYET VAR · OPERASYON PANELİ</span><span>Gerçek veriler · Son açılışta yenilenir</span></footer>
    </div>
  </main>;
}
