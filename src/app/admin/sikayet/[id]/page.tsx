import { formatTrMobile } from "@/lib/phone";
import LogoUpload from "@/components/forms/LogoUpload";
import { setCompanyContactEmailAdmin } from "@/app/actions/admin";
import Link from "next/link";
import Attachments from "@/components/Attachments";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, STATUS_LABEL } from "@/lib/util";
import { approveComplaint, editComplaint, rejectComplaint, removeComplaint, setComplaintResolvedAdmin, sendComplaintEmailAdmin } from "@/app/actions/admin";
import { groupCategories } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function EditComplaint({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string; hata?: string; epostakaydedildi?: string; epostahata?: string; cozuldu?: string; cozulmedi?: string; epostagonderildi?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const [c, categories] = await Promise.all([
    db.complaint.findUnique({ where: { id }, include: { company: true, user: true, reports: true, attachments: { orderBy: { createdAt: "asc" } } } }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  if (!c) notFound();
  const back = `/admin/sikayet/${id}`;
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
      <Link href="/admin" className="text-sm text-slate-500">← Yönetim paneli</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">İçerik yönetimi</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Şikâyet detayları</h1><p className="mt-1 text-sm text-slate-500">Kaydı incele, sahibine ulaş ve çözüm durumunu yönet.</p></div><span className={c.resolved ? "rounded-full bg-emerald-100 px-4 py-2 text-sm font-bold text-emerald-800" : "rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800"}>{c.resolved ? "✓ Çözüldü" : "● Çözüm bekliyor"}</span></div>
      {sp.kaydedildi && <div className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">Kaydedildi.</div>}
      {sp.hata && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{sp.hata === "ornek-cozum" ? "Temsili içeriklerde gerçek çözüm durumu işaretlenemez." : "Başlık en az 5, metin en az 20 karakter olmalı."}</div>}{sp.cozuldu && <div className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Şikâyet çözüldü olarak işaretlendi.</div>}{sp.cozulmedi && <div className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">Şikâyet yeniden çözüm bekliyor durumuna alındı.</div>}{sp.epostagonderildi && <div className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">E-posta başarıyla gönderildi.</div>}{sp.epostahata && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{({ornek:"Temsili kayıtlara e-posta gönderilemez.",adres:"Şikâyet sahibinin e-posta adresi bulunamadı.",metin:"Konu ve mesaj alanlarını kontrol edin.",kapali:"E-posta gönderimi şu anda kapalı. E-posta sağlayıcısını etkinleştirin.",gonderilemedi:"E-posta gönderilemedi. Sağlayıcı ayarlarını kontrol edin."} as Record<string,string>)[sp.epostahata] || "E-posta gönderilemedi."}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="font-extrabold text-slate-900">Kayıt özeti</h2><span className="text-xs text-slate-400">#{c.id.slice(0,8)}</span></div><div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
        <span>Durum: <b>{STATUS_LABEL[c.status]}</b></span><span>Firma: <b>{c.guestCompanyName || c.company.name}</b>{c.guestCompanyName && <small className="ml-1 text-amber-700">(onayda firma kaydı oluşturulacak)</small>}</span>
        <span>Yazan: {c.guestSubmission ? <><b>Üyeliksiz gönderim</b> · {c.guestName || "İsim belirtilmedi"} · {c.guestEmail || "E-posta paylaşılmadı"}</> : <>{c.user.name} ({c.user.email}{c.user.phone ? " · ☎ " + formatTrMobile(c.user.phone) : ""})</>} {c.anonymous && <b className="rounded bg-slate-200 px-1.5 py-0.5 text-xs text-slate-700">anonim paylaşım: herkese “Anonim Üye” görünür</b>}</span><span>Bildirim sayısı: {c.reports.length}</span>
        <span>Gönderim: {formatDate(c.createdAt)}</span><span>IP: <code>{c.ip}</code></span>
        <span className="sm:col-span-2 break-all text-xs">Tarayıcı: {c.userAgent || "-"}</span>
      </div>
      </div>
      {c.attachments.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-semibold text-slate-700">Ekler ({c.attachments.length})</div>
          <Attachments items={c.attachments} adminBack={back} compact />
        </div>
      )}
      <LogoUpload name={c.company.name} logoKey={c.company.logoKey} companyId={c.companyId} />
      <form action={setCompanyContactEmailAdmin} className="rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm" data-testid="admin-company-email">
        <input type="hidden" name="companyId" value={c.companyId} /><input type="hidden" name="back" value={back} />
        <label className="label">Firma iletişim e-postası ({c.company.name})</label>
        <p className="text-xs text-slate-500">Bu firma hakkında bir şikayet ilk kez onaylandığında bu adrese bir bilgilendirme e-postası gider (şikayet başına en fazla bir; firma başına günde 3). Boş bırakırsanız gitmez.</p>
        {sp.epostakaydedildi && <div className="rounded-xl bg-brand-50 p-2 text-brand-700">E-posta kaydedildi.</div>}
        {sp.epostahata && <div className="rounded-xl bg-rose-50 p-2 text-rose-700">Geçerli bir e-posta yazın.</div>}
        <div className="flex gap-2"><input name="contactEmail" type="email" defaultValue={c.company.contactEmail ?? ""} className="input flex-1" /><button className="btn-outline">Kaydet</button></div>
      </form>
      <form action={editComplaint} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <input type="hidden" name="id" value={c.id} />
        <div><label className="label">Başlık</label><input name="title" defaultValue={c.title} className="input" /></div>
        <div><label className="label">Kategori</label>
          <select name="categoryId" defaultValue={c.categoryId} className="input">{groupCategories(categories).map(([g, list]) => <optgroup key={g} label={g}>{list.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.name}</option>)}</optgroup>)}</select>
        </div>
        <div><label className="label">Metin</label><textarea name="body" defaultValue={c.body} rows={10} className="input" /></div>
        <button className="btn-primary">Kaydet</button>
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-3 font-extrabold">Çözüm durumu</h2><p className="mb-4 text-sm text-slate-500">Gerçek şikâyetlerde çözüm durumunu buradan güncelleyebilirsin. Temsili içeriklerin istatistikleri etkilemesine izin verilmez.</p>{!c.isSample ? <form action={setComplaintResolvedAdmin} className="mb-4"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="resolved" value={String(!c.resolved)} /><button className={c.resolved ? "w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100 sm:w-auto" : "w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 sm:w-auto"}>{c.resolved ? "↶ Çözülmedi olarak işaretle" : "✓ Çözüldü olarak işaretle"}</button></form> : <p className="mb-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">Bu kayıt temsili olduğu için çözüm durumu değiştirilemez.</p>}</section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-extrabold">Şikâyet sahibine e-posta gönder</h2><p className="mt-1 text-sm text-slate-500">Mesaj yalnızca şikâyet sahibine gönderilir; e-posta adresi herkese açık gösterilmez.</p><form action={sendComplaintEmailAdmin} className="mt-4 space-y-3"><input type="hidden" name="id" value={c.id} /><div><label className="label">Konu</label><input name="subject" required minLength={3} maxLength={120} defaultValue={"İFŞA ŞİKAYET VAR - " + c.title.slice(0,75)} className="input" /></div><div><label className="label">Mesaj</label><textarea name="message" required minLength={5} maxLength={4000} rows={5} placeholder="Şikâyet sahibine iletmek istediğin mesaj..." className="input" /></div><button disabled={c.isSample} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">✉ E-postayı gönder</button></form></section>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-3 font-extrabold">Yayın ve moderasyon işlemleri</h2><div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {c.status !== "APPROVED" && <form action={approveComplaint}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-primary">✓ Onayla ve yayınla</button></form>}
        {c.status !== "REJECTED" && <form action={rejectComplaint} className="flex gap-2"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><input name="reason" placeholder="Ret sebebi" className="input" /><button className="btn-danger">Reddet</button></form>}
        {c.status !== "REMOVED" && <form action={removeComplaint}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Yayından kaldır</button></form>}
      </div>
    </div>
    </div>
  );
}
