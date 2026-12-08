import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Üye Yönetimi" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; durum?: string }> }) {
  await requireAdmin();
  const { q = "", durum = "all" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const where = {
    ...(term ? { OR: [{ name: { contains: term } }, { email: { contains: term } }, { phone: { contains: term } }] } : {}),
    ...(durum === "admin" ? { role: "ADMIN" } : durum === "dogrulanmis" ? { emailVerified: { not: null } } : durum === "dogrulanmamis" ? { emailVerified: null } : {}),
  };
  const [users, total, admins, verified, recent] = await Promise.all([
    db.user.findMany({
      where, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, name: true, email: true, phone: true, role: true, emailVerified: true, verifiedUntil: true, createdAt: true, company: { select: { name: true, slug: true } }, _count: { select: { complaints: true, comments: true } } },
    }),
    db.user.count(), db.user.count({ where: { role: "ADMIN" } }),
    db.user.count({ where: { emailVerified: { not: null } } }),
    db.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
  ]);
  return (
    <main className="mx-auto max-w-7xl px-4 py-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Üye ve firma</p><h1 className="mt-1 text-3xl font-black">Üye yönetimi</h1><p className="mt-2 text-sm text-slate-500">Üye hesaplarını, doğrulama durumlarını ve platform katkılarını inceleyin.</p></div>
        <Link href="/admin/ozet" className="btn-outline">← Kokpite dön</Link>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[[ "Toplam üye", total ],[ "Yönetici hesabı", admins ],[ "E-postası doğrulanmış", verified ],[ "Son 7 gün kayıt", recent ]].map(([label, value]) => <div className="card p-4" key={label}><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{Number(value).toLocaleString("tr-TR")}</p></div>)}
      </div>
      <form className="card mt-6 flex flex-wrap items-end gap-3 p-4" action="/admin/uyeler">
        <label className="min-w-[220px] flex-1"><span className="label">Üye ara</span><input className="input" name="q" defaultValue={q} placeholder="Ad, e-posta veya telefon" /></label>
        <label><span className="label">Hesap filtresi</span><select className="input" name="durum" defaultValue={durum}><option value="all">Tüm hesaplar</option><option value="dogrulanmis">E-posta doğrulanmış</option><option value="dogrulanmamis">E-posta doğrulanmamış</option><option value="admin">Yöneticiler</option></select></label>
        <button className="btn-primary" type="submit">Filtrele</button><Link className="btn-outline" href="/admin/uyeler">Temizle</Link>
      </form>
      <div className="mt-4 flex items-center justify-between"><h2 className="font-extrabold">Üye kayıtları</h2><span className="text-xs text-slate-500">En yeni kayıtlar · En fazla 50 sonuç</span></div>
      <div className="card mt-3 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Üye</th><th className="p-4">Hesap</th><th className="p-4">Firma</th><th className="p-4">Katkı</th><th className="p-4">Kayıt tarihi</th><th className="p-4">Mavi tik</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{users.map(u => <tr key={u.id} className="hover:bg-slate-50"><td className="p-4"><p className="font-bold">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p>{u.phone && <p className="text-xs text-slate-400">{u.phone}</p>}</td><td className="p-4"><span className={u.role === "ADMIN" ? "rounded-full bg-violet-100 px-2 py-1 text-xs font-bold text-violet-800" : "rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700"}>{u.role === "ADMIN" ? "Yönetici" : "Üye"}</span><p className="mt-2 text-xs text-slate-500">{u.emailVerified ? "E-posta doğrulandı" : "E-posta doğrulanmadı"}</p></td><td className="p-4">{u.company ? <Link className="font-semibold text-indigo-700 hover:underline" href={`/firma/${u.company.slug}`}>{u.company.name}</Link> : <span className="text-slate-400">Bağlı değil</span>}</td><td className="p-4 text-xs text-slate-600">{u._count.complaints} şikâyet<br />{u._count.comments} yorum</td><td className="p-4 text-xs text-slate-600">{formatDate(u.createdAt)}</td><td className="p-4 text-xs">{u.verifiedUntil && u.verifiedUntil > new Date() ? <span className="font-bold text-sky-700">Aktif</span> : <span className="text-slate-400">Yok / süresi dolmuş</span>}</td></tr>)}</tbody>
        </table>
        {users.length === 0 && <p className="p-8 text-center text-sm text-slate-500">Aramanızla eşleşen üye bulunamadı.</p>}
      </div>
      <p className="mt-3 text-xs text-slate-400">Bu ekran salt okunurdur. Hesap kapatma, rol değiştirme veya üyeye müdahale işlemleri güvenli yetkilendirme ve denetim akışı kurulmadan açılmaz.</p>
    </main>
  );
}
