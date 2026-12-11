import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ziyaret ve Oturum Analizi | İFŞA" };

type Summary = { sessions: number; members: number; seconds: number; avg: number };
type Member = { userId: string; name: string; email: string; sessions: number; seconds: number; lastSeen: number };
const mins = (seconds: number) => { const m = Math.floor(seconds / 60), s = seconds % 60; return m ? `${m} dk ${s} sn` : `${s} sn`; };

export default async function VisitAnalyticsPage() {
  await requireAdmin();
  const { env } = getCloudflareContext();
  const [summary, members] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS sessions, COUNT(DISTINCT "userId") AS members, COALESCE(SUM("activeSeconds"),0) AS seconds, COALESCE(AVG("activeSeconds"),0) AS avg FROM "SessionActivity" WHERE "lastSeenAt" >= ?1').bind(Math.floor(Date.now()/1000)-30*86400).first<Summary>(),
    env.DB.prepare('SELECT s."userId", u."name", u."email", COUNT(*) AS sessions, SUM(s."activeSeconds") AS seconds, MAX(s."lastSeenAt") AS lastSeen FROM "SessionActivity" s JOIN "User" u ON u."id"=s."userId" WHERE s."lastSeenAt" >= ?1 GROUP BY s."userId",u."name",u."email" ORDER BY seconds DESC LIMIT 100').bind(Math.floor(Date.now()/1000)-30*86400).all<Member>(),
  ]);
  const data = summary ?? { sessions: 0, members: 0, seconds: 0, avg: 0 };
  return <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
    <header><p className="text-[10px] font-black uppercase tracking-[.2em] text-indigo-600">İFŞA · ANALİTİK</p><h1 className="mt-1 text-2xl font-black">Üye ziyaret ve aktif süre analizi</h1><p className="mt-2 text-sm text-slate-500">Son 30 gün · Yalnızca yönetici görünümü · Sekme arka plandayken ve kullanıcı 2 dakika hareketsizken süre sayılmaz.</p></header>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["Oturum",data.sessions.toLocaleString("tr-TR")],["Aktif üye",data.members.toLocaleString("tr-TR")],["Toplam aktif süre",mins(data.seconds)],["Oturum ortalaması",mins(Math.round(data.avg))]].map(([label,value])=><div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{value}</p></div>)}
    </section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-4"><h2 className="font-extrabold">En uzun aktif süre geçiren üyeler</h2><p className="mt-1 text-xs text-slate-500">Son 30 gün · En fazla 100 üye</p></div>
      {members.results?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Üye</th><th className="p-3">Oturum</th><th className="p-3">Aktif süre</th><th className="p-3">Son görülme</th></tr></thead><tbody>{members.results.map(m=><tr key={m.userId} className="border-t border-slate-100"><td className="p-3"><b>{m.name}</b><span className="block text-xs text-slate-500">{m.email}</span></td><td className="p-3 tabular-nums">{m.sessions}</td><td className="p-3 font-bold tabular-nums">{mins(m.seconds)}</td><td className="p-3 text-xs text-slate-500">{new Date(m.lastSeen*1000).toLocaleString("tr-TR")}</td></tr>)}</tbody></table></div> : <p className="p-6 text-sm text-slate-500">Henüz oturum verisi yok. Yeni aktif ziyaretler geldikçe burada görünecek.</p>}
    </section>
    <p className="text-xs leading-5 text-slate-500">Ölçüm, oturum anahtarı ve aktif saniye ile yapılır; ham IP ve tarayıcı parmak izi saklanmaz. Bu özellik devreye alınmadan önce gizlilik/KVKK aydınlatma metnine eklenmelidir.</p>
  </main>;
}
