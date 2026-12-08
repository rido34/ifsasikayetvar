"use client";
import { useActionState, useEffect, useMemo, useState } from "react";
import { createComplaint } from "@/app/actions/complaints";
import { FormMessage } from "@/components/Notice";
import { detectPII } from "@/lib/pii";
import Turnstile from "@/components/Turnstile";
import SubmitButton from "./SubmitButton";
import AttachmentPicker from "./AttachmentPicker";
import CategoryPicker from "@/components/categories/CategoryPicker";

type Co = { id: string; name: string };

export default function ComplaintForm({ categories, initialCompany, uploadsEnabled = true, siteKey, defaultAnonymous = false, maxPhotos = 5, guestMode = false }: { guestMode?: boolean; maxPhotos?: number; siteKey?: string; defaultAnonymous?: boolean; categories: { id: string; name: string; icon: string; slug?: string; groupName?: string | null }[]; initialCompany?: Co | null; uploadsEnabled?: boolean }) {
  const [state, action] = useActionState(createComplaint, undefined);
  const [company, setCompany] = useState<Co | null>(initialCompany ?? null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Co[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [uploading, setUploading] = useState(false);
  const [similar, setSimilar] = useState<{ id: string; title: string; company: string; createdAt: string }[]>([]);

  useEffect(() => {
    if (company || q.trim().length < 1) { setResults([]); return; }
    const t = setTimeout(async () => {
      const r = await fetch(`/api/companies?q=${encodeURIComponent(q.trim())}`);
      setResults(await r.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q, company]);

  useEffect(() => {
    const query = title.trim();
    if (query.length < 8) { setSimilar([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/complaints/similar?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (response.ok) {
          const data = await response.json() as { items?: { id: string; title: string; company: string; createdAt: string }[] };
          setSimilar(Array.isArray(data.items) ? data.items : []);
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setSimilar([]);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [title]);

  const pii = useMemo(() => detectPII(title + "\n" + body), [title, body]);
  const exact = results.some((r) => r.name.toLocaleLowerCase("tr") === q.trim().toLocaleLowerCase("tr"));

  return (
    <form action={action} className="card space-y-5 p-6 md:p-8">
      {guestMode && <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"><b>Üyeliksiz gönderim</b><p className="mt-1">Hesap açmadan şikayet gönderebilirsin. İsim ve e-posta isteğe bağlıdır; iletişim bilgilerin herkese açık yayınlanmaz. Şikayet yalnızca yönetici onayından sonra görünür.</p></div>}
      {guestMode && <div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Adın (isteğe bağlı)</label><input name="guestName" maxLength={60} className="input" autoComplete="name" placeholder="Adın veya takma adın" /></div><div><label className="label">E-posta (isteğe bağlı)</label><input name="guestEmail" type="email" maxLength={120} className="input" autoComplete="email" placeholder="Yalnızca yönetici görür" /></div></div>}
      <div>
        <label className="label">Hangi firmayı şikayet ediyorsunuz?</label>
        {company ? (
          <div className="flex items-center justify-between rounded-xl border border-brand-500 bg-brand-50 px-4 py-2.5">
            <span className="font-semibold">{company.name}</span>
            <button type="button" onClick={() => { setCompany(null); setQ(""); }} className="text-sm text-slate-500 hover:text-rose-600">Değiştir</button>
            <input type="hidden" name="companyId" value={company.id} />
          </div>
        ) : (
          <div className="relative">
            <input value={q} onChange={(e) => setQ(e.target.value)} name="newCompany" placeholder="Firma adını yazın…" className="input" autoComplete="off" data-testid="company-search" />
            {q.trim().length > 0 && (
              <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {results.map((r) => (
                  <button type="button" key={r.id} onClick={() => setCompany(r)} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50">{r.name}</button>
                ))}
                {!exact && q.trim().length >= 2 && (
                  <div className="border-t border-slate-100 px-4 py-2.5 text-sm text-slate-500">
                    {guestMode ? <>Listede olmayan firmalar için şimdilik yönetici incelemesi gerekiyor.</> : <>➕ Listede yok mu? <b>“{q.trim()}”</b> yeni firma olarak eklenecek.</>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div>
        <label className="label">Kategori</label>
        <CategoryPicker categories={categories} name="categoryId" required placeholder="Kategori seçin veya arayın…" />
      </div>

      <div>
        <label className="label">Başlık</label>
        <input name="title" required minLength={10} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn. Siparişim 3 haftadır teslim edilmedi" className="input" />
        <div className="mt-1 text-right text-xs text-slate-400">{title.length}/120</div>
        {similar.length > 0 && (
          <aside className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3" aria-live="polite" data-testid="similar-complaints">
            <p className="text-sm font-bold text-sky-950">Benzer şikayetler bulundu</p>
            <p className="mt-1 text-xs text-sky-800">Göndermeden önce mevcut kayıtları kontrol ederek aynı konunun tekrar açılmasını önleyebilirsiniz.</p>
            <ul className="mt-2 space-y-2">
              {similar.map((item) => (
                <li key={item.id}>
                  <a href={`/sikayet/${item.id}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-sky-900 underline">{item.title}</a>
                  <span className="ml-2 text-xs text-sky-700">{item.company}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      <div>
        <label className="label">Şikayetiniz</label>
        <textarea name="body" required minLength={50} maxLength={5000} rows={8} value={body} onChange={(e) => setBody(e.target.value)} className="input" placeholder="Yaşadığınız sorunu tarih, sipariş no gibi detaylarla anlatın. Hakaret ve kişisel veri içermemelidir." />
        <div className="mt-1 text-right text-xs text-slate-400">{body.length}/5000 (en az 50)</div>
        {pii.length > 0 && (
          <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" data-testid="pii-warning">
            ⚠️ Metninizde kişisel veri olabilir: <b>{pii.join(", ")}</b>. Güvenliğiniz için bunlar yayında otomatik olarak gizlenecek (****). Mümkünse kaldırın.
          </div>
        )}
      </div>

      {uploadsEnabled && <AttachmentPicker onBusy={setUploading} maxPhotos={maxPhotos} />}

      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" name="terms" required className="mt-1" />
        <span>Yazdıklarımın doğru olduğunu, hakaret ve kişisel veri içermediğini; <a href="/yasal/kullanim-kosullari" target="_blank" className="text-brand-700 underline">Kullanım Koşulları</a>'nı kabul ettiğimi onaylıyorum. IP adresimin ve gönderim zamanımın 5651 sayılı Kanun gereği saklanacağını biliyorum.</span>
      </label>

      {!guestMode && <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" data-testid="anonymous-option">
        <input type="checkbox" name="anonymous" defaultChecked={defaultAnonymous} className="mt-0.5 h-4 w-4" />
        <span><b>Anonim paylaş</b><span className="block text-xs text-slate-500">İşaretlersen şikayetinde adın ve fotoğrafın herkese açık yerlerde görünmez; “Anonim Üye” yazar. Moderatörler hesabını görmeye devam eder.</span></span>
      </label>}
      {guestMode && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Gizlilik: Üyeliksiz gönderilerin herkese açık sayfalarda daima “Anonim Üye” olarak görünür. Adın ve e-posta adresin yalnızca yönetici panelinde tutulur.</div>}
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      {uploading && <p className="text-center text-sm text-amber-600">Dosyalar yükleniyor, bitince gönderebilirsiniz…</p>}
      <SubmitButton disabled={uploading} className="btn-primary w-full py-3 text-base">Şikayeti gönder</SubmitButton>
      <p className="text-center text-xs text-slate-400">{guestMode ? "Gönderin yönetici paneline düşer; onaylanmadan yayınlanmaz. Fotoğraf ve video ekleyebilirsin; dosyalar yalnızca yönetici onayından sonra görünür." : "Şikayetiniz moderatör onayından sonra yayınlanır."}</p>
    </form>
  );
}
