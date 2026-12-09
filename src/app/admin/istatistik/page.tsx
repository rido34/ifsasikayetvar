import Link from "next/link";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gizli Etkileşim İstatistikleri" };

type Row = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0);
const fmt = (v: unknown) => n(v).toLocaleString("tr-TR");

export default async function AdminStatistics() {
  await requireAdmin();
  const DB = (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
  const [daily, totals, reactions, popular, recent] = await Promise.all([
    DB.prepare('SELECT "date", "pageViews", "visitors" FROM "DailyStats" ORDER BY "date" DESC LIMIT 30').all<Row>(),
    DB.prepare(`SELECT
      (SELECT COALESCE(SUM("pageViews"),0) FROM "DailyStats") AS pageViews,
      (SELECT COALESCE(SUM("visitors"),0) FROM "DailyStats") AS visitorDays,
      (SELECT COALESCE(SUM("views"),0) FROM "Complaint" WHERE "status"='APPROVED' AND "isSample"=0) AS complaintViews,
      (SELECT COUNT(*) FROM "Complaint" WHERE "status"='APPROVED' AND "isSample"=0) AS published,
      (SELECT COUNT(*) FROM "MeToo" m JOIN "Complaint" c ON c."id"=m."complaintId" WHERE c."status"='APPROVED' AND c."isSample"=0) AS meToo,
      (SELECT COUNT(*) FROM "Vote" v JOIN "Complaint" c ON c."id"=v."targetId" WHERE v."targetType"='COMPLAINT' AND v."value"=1 AND c."status"='APPROVED' AND c."isSample"=0) AS complaintLikes,
      (SELECT COUNT(*) FROM "Vote" v JOIN "Complaint" c ON c."id"=v."targetId" WHERE v."targetType"='COMPLAINT' AND v."value"=-1 AND c."status"='APPROVED' AND c."isSample"=0) AS complaintDislikes,
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMMENT' AND "value"=1) AS commentLikes,
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMMENT' AND "value"=-1) AS commentDislikes,
      (SELECT COUNT(*) FROM "Comment" WHERE "status"='APPROVED') AS approvedComments
    `).first<Row>(),
    DB.prepare(`SELECT
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMPLAINT' AND "value"=1) AS likes,
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMPLAINT' AND "value"=-1) AS dislikes,
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMMENT' AND "value"=1) AS commentLikes,
      (SELECT COUNT(*) FROM "Vote" WHERE "targetType"='COMMENT' AND "value"=-1) AS commentDislikes
    `).first<Row>(),
    DB.prepare(`SELECT c."id", c."title", c."views", c."meTooCount", co."name" AS company,
      (SELECT COUNT(*) FROM "Vote" v WHERE v."targetType"='COMPLAINT' AND v."targetId"=c."id" AND v."value"=1) AS likes,
      (SELECT COUNT(*) FROM "Vote" v WHERE v."targetType"='COMPLAINT' AND v."targetId"=c."id" AND v."value"=-1) AS dislikes
      FROM "Complaint" c JOIN "Company" co ON co."id"=c."companyId"
      WHERE c."status"='APPROVED' AND c."isSample"=0
      ORDER BY c."views" DESC LIMIT 10`).all<Row>(),
    DB.prepare('SELECT MIN("date") AS firstDay, MAX("date") AS lastDay FROM "DailyStats"').first<Row>(),
  ]);
  const days = [...(daily.results ?? [])].reverse();
  const maxViews = Math.max(1, ...days.map(r => n(r.pageViews)));
  const t = totals ?? {};
  const r = reactions ?? {};
  const totalLikes = n(r.likes) + n(r.commentLikes);
  const totalDislikes = n(r.dislikes) + n(r.commentDislikes);
  const firstDay = recent?.firstDay ? String(recent.firstDay) : null;
  const lastDay = recent?.lastDay ? String(recent.lastDay) : null;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Yalnızca yönetici görebilir</p><h1 className="mt-1 text-3xl font-black">Gizli etkileşim istatistikleri</h1><p className="mt-2 text-sm text-slate-500">Ziyaret, okuma, beğeni ve “Bana da oldu” verileri. Bu ekran ziyaretçilere açık değildir.</p></div>
        <Link href="/admin/ozet" className="btn-outline">← Yönetim kokpiti</Link>
      </div>
      <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Toplam ziyaretçi-günü", fmt(t.visitorDays), "Günlük tekil ziyaretçi toplamı"],
          ["Sayfa görüntüleme", fmt(t.pageViews), "Takip sisteminin ölçtüğü tüm sayfalar"],
          ["Şikâyet okunma / görüntülenme", fmt(t.complaintViews), "Yayındaki gerçek şikâyet sayfaları"],
          ["Bana da oldu", fmt(t.meToo), "Toplam destek tıklaması"],
          ["Beğeni", fmt(totalLikes), "Şikâyet + yorum beğenileri"],
          ["Beğenmeme", fmt(totalDislikes), "Şikâyet + yorum beğenmeme"],
          ["Yayındaki şikâyet", fmt(t.published), "Kurgusal içerikler hariç"],
          ["Onaylı yorum", fmt(t.approvedComments), "Yayındaki kullanıcı yorumları"],
        ].map(([label,value,detail]) => <div key={label} className="card p-5"><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-black tabular-nums">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>)}
      </section>
      <section className="mt-8 card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold">Son 30 gün ziyaret grafiği</h2><span className="text-xs text-slate-500">{firstDay ?? "Henüz veri yok"}{lastDay ? " – " + lastDay : ""}</span></div>
        {days.length ? <div className="mt-5 flex h-52 items-end gap-1 border-b border-slate-200 pb-1">{days.map((d) => <div key={String(d.date)} title={String(d.date) + ": " + fmt(d.pageViews) + " görüntüleme / " + fmt(d.visitors) + " ziyaretçi"} className="group flex h-full min-w-0 flex-1 flex-col justify-end"><div className="w-full rounded-t bg-indigo-500 group-hover:bg-indigo-700" style={{height: Math.max(2, n(d.pageViews) / maxViews * 100) + "%"}}/><span className="mt-1 hidden truncate text-center text-[9px] text-slate-400 sm:block">{String(d.date).slice(5)}</span></div>)}</div> : <p className="mt-4 text-sm text-slate-500">Henüz ziyaret istatistiği kaydı yok.</p>}
        <p className="mt-3 text-xs text-slate-500">Not: Tekil ziyaretçi sayısı günlük bazdadır; farklı günlerde tekrar gelen aynı kişi ayrı günlerde sayılabilir. Takip başlangıç tarihinden önceki ziyaretler bulunmaz.</p>
      </section>
      <section className="mt-8 card overflow-hidden">
        <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-extrabold">En çok okunan şikâyetler</h2><p className="mt-1 text-xs text-slate-500">Gerçek, yayındaki içerikler; örnek içerikler hariç.</p></div>
        {(popular.results ?? []).length ? <div className="divide-y divide-slate-100">{popular.results.map((c) => <div key={String(c.id)} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="font-bold">{String(c.title)}</p><p className="text-xs text-slate-500">{String(c.company)}</p></div><div className="flex flex-wrap gap-3 text-xs tabular-nums text-slate-600"><span>👁 {fmt(c.views)}</span><span>👍 {fmt(c.likes)}</span><span>👎 {fmt(c.dislikes)}</span><span>🤝 {fmt(c.meTooCount)}</span></div></div>)}</div> : <p className="p-5 text-sm text-slate-500">Henüz yayınlanmış şikâyet yok.</p>}
      </section>
      <p className="mt-6 text-xs text-slate-400">Gizlilik: Bu sayfa requireAdmin kontrolüyle korunur. İstatistikler toplu gösterilir; beğenen veya “Bana da oldu” diyen kişilerin kimlikleri gösterilmez.</p>
    </main>
  );
}
