import { formatTrMobile } from "@/lib/phone";
import LogoUpload from "@/components/forms/LogoUpload";
import { setCompanyContactEmailAdmin } from "@/app/actions/admin";
import Link from "next/link";
import Attachments from "@/components/Attachments";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, STATUS_LABEL } from "@/lib/util";
import { approveComplaint, editComplaint, rejectComplaint, removeComplaint, sendComplaintMessage, setComplaintResolvedAdmin } from "@/app/actions/admin";
import { groupCategories } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function EditComplaint({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string; hata?: string; epostakaydedildi?: string; epostahata?: string; epostagonderildi?: string; cozuldu?: string; cozulmedi?: string; hata?: string }> }) {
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
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/admin" className="text-sm text-slate-500">← Yönetim paneli</Link>
      <h1 className="mt-2 text-2xl font-extrabold">Şikayeti düzenle</h1>
      {sp.kaydedildi && <div className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">Kaydedildi.</div>}
      {sp.hata && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Başlık en az 5, metin en az 20 karakter olmalı.</div>}
      {sp.cozuldu === "1" && <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">✓ Şikâyet çözüldü olarak işaretlendi.</div>}
      {sp.cozulmedi === "1" && <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">Şikâyet yeniden çözülmemiş olarak işaretlendi.</div>}
      {sp.hata === "ornek-cozum" && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Kurgu örnek içeriklerde çözüm durumu değiştirilemez.</div>}
      <form action={setComplaintResolvedAdmin} className="card mt-4 flex flex-wrap items-center justify-between gap-3 p-4" data-testid="admin-resolved-control">
        <input type="hidden" name="id" value={c.id} />
        <div><b className="block">Şikâyet çözüm durumu</b><span className="text-xs text-slate-500">Bu işlem yalnızca yönetici panelinde kayıt durumunu günceller.</span></div>
        {c.resolved
          ? <><input type="hidden" name="resolved" value="false" /><button className="btn-outline">↩ Çözülmedi olarak işaretle</button></>
          : <><input type="hidden" name="resolved" value="true" /><button className="btn-primary">✓ Çözüldü olarak işaretle</button></>}
      </form>
      <div className="card mt-4 grid gap-1 p-4 text-sm text-slate-600 sm:grid-cols-2">
        <span>Durum: <b>{STATUS_LABEL[c.status]}</b></span><span>Firma: <b>{c.guestCompanyName || c.company.name}</b>{c.guestCompanyName && <small className="ml-1 text-amber-700">(onayda firma kaydı oluşturulacak)</small>}</span>
        <span>Yazan: {c.guestSubmission ? <><b>Üyeliksiz gönderim</b> · {c.guestName || "İsim belirtilmedi"} · {c.guestEmail || "E-posta paylaşılmadı"}</> : <>{c.user.name} ({c.user.email}{c.user.phone ? " · ☎ " + formatTrMobile(c.user.phone) : ""})</>} {c.anonymous && <b className="rounded bg-slate-200 px-1.5 py-0.5 text-xs text-slate-700">anonim paylaşım: herkese “Anonim Üye” görünür</b>}</span><span>Bildirim sayısı: {c.reports.length}</span>
        <span>Gönderim: {formatDate(c.createdAt)}</span><span>IP: <code>{c.ip}</code></span>
        <span className="sm:col-span-2 break-all text-xs">Tarayıcı: {c.userAgent || "-"}</span>
      </div>
      {c.attachments.length > 0 && (
        <div className="card mt-4 p-4">
          <div className="text-sm font-semibold text-slate-700">Ekler ({c.attachments.length})</div>
          <Attachments items={c.attachments} adminBack={back} compact />
        </div>
      )}
      {sp.epostagonderildi === "1" && <div className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">E-posta gönderildi.</div>}
      {sp.epostagonderildi === "0" && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">E-posta gönderilemedi. Sağlayıcı ayarlarını kontrol edin.</div>}
      {sp.epostahata && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{sp.epostahata === "kapali" ? "E-posta gönderimi şu anda kapalı veya sağlayıcı yapılandırılmamış." : sp.epostahata === "adres" ? "Bu şikâyet için kayıtlı e-posta adresi bulunamadı." : sp.epostahata === "konu" ? "E-posta konusu en az 3 karakter olmalı." : "Mesaj en az 5 karakter olmalı."}</div>}
      <form action={sendComplaintMessage} className="card mt-4 space-y-3 p-4" data-testid="admin-complaint-email">
        <input type="hidden" name="id" value={c.id} />
        <div><h2 className="font-bold text-slate-900">Şikâyet sahibine e-posta gönder</h2><p className="mt-1 text-xs text-slate-500">Alıcı: {c.guestSubmission ? (c.guestEmail || "E-posta kayıtlı değil") : c.user.email}. Bu adres yalnızca yöneticiye görünür.</p></div>
        <div><label className="label">Konu</label><input name="subject" required minLength={3} maxLength={120} defaultValue={c.status === "PENDING" ? "Şikâyetiniz hakkında" : "Şikâyetinizle ilgili bilgilendirme"} className="input" /></div>
        <div><label className="label">Mesaj</label><textarea name="message" required minLength={5} maxLength={4000} rows={5} className="input" placeholder="Üyeye iletmek istediğiniz mesajı yazın..." /></div>
        <button className="btn-primary">E-postayı gönder</button>
      </form>
      <LogoUpload name={c.company.name} logoKey={c.company.logoKey} companyId={c.companyId} />
      <form action={setCompanyContactEmailAdmin} className="card mt-4 space-y-2 p-4 text-sm" data-testid="admin-company-email">
        <input type="hidden" name="companyId" value={c.companyId} /><input type="hidden" name="back" value={back} />
        <label className="label">Firma iletişim e-postası ({c.company.name})</label>
        <p className="text-xs text-slate-500">Bu firma hakkında bir şikayet ilk kez onaylandığında bu adrese bir bilgilendirme e-postası gider (şikayet başına en fazla bir; firma başına günde 3). Boş bırakırsanız gitmez.</p>
        {sp.epostakaydedildi && <div className="rounded-xl bg-brand-50 p-2 text-brand-700">E-posta kaydedildi.</div>}
        {sp.epostahata && <div className="rounded-xl bg-rose-50 p-2 text-rose-700">Geçerli bir e-posta yazın.</div>}
        <div className="flex gap-2"><input name="contactEmail" type="email" defaultValue={c.company.contactEmail ?? ""} className="input flex-1" /><button className="btn-outline">Kaydet</button></div>
      </form>
      <form action={editComplaint} className="card mt-4 space-y-4 p-5">
        <input type="hidden" name="id" value={c.id} />
        <div><label className="label">Başlık</label><input name="title" defaultValue={c.title} className="input" /></div>
        <div><label className="label">Kategori</label>
          <select name="categoryId" defaultValue={c.categoryId} className="input">{groupCategories(categories).map(([g, list]) => <optgroup key={g} label={g}>{list.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.name}</option>)}</optgroup>)}</select>
        </div>
        <div><label className="label">Metin</label><textarea name="body" defaultValue={c.body} rows={10} className="input" /></div>
        <button className="btn-primary">Kaydet</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {c.status !== "APPROVED" && <form action={approveComplaint}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-primary">✓ Onayla ve yayınla</button></form>}
        {c.status !== "REJECTED" && <form action={rejectComplaint} className="flex gap-2"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><input name="reason" placeholder="Ret sebebi" className="input" /><button className="btn-danger">Reddet</button></form>}
        {c.status !== "REMOVED" && <form action={removeComplaint}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Yayından kaldır</button></form>}
      </div>
    </div>
  );
}
