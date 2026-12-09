"use client";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createComplaint } from "@/app/actions/complaints";
import { FormMessage } from "@/components/Notice";
import { detectPII } from "@/lib/pii";
import Turnstile from "@/components/Turnstile";
import SubmitButton from "./SubmitButton";
import AttachmentPicker from "./AttachmentPicker";
import CategoryPicker from "@/components/categories/CategoryPicker";

type Co = { id: string; name: string };
type Draft = { companyQuery: string; title: string; body: string; savedAt: number };
const DRAFT_KEY = "ifsasikayetvar-complaint-draft-v1";

export default function ComplaintForm({ categories, initialCompany, uploadsEnabled = true, siteKey, defaultAnonymous = false, maxPhotos = 5, guestMode = false }: { guestMode?: boolean; maxPhotos?: number; siteKey?: string; defaultAnonymous?: boolean; categories: { id: string; name: string; icon: string; slug?: string; groupName?: string | null }[]; initialCompany?: Co | null; uploadsEnabled?: boolean }) {
  const [state, action] = useActionState(createComplaint, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);
  const [company, setCompany] = useState<Co | null>(initialCompany ?? null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Co[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [uploading, setUploading] = useState(false);
  const [similar, setSimilar] = useState<{ id: string; title: string; company: string; createdAt: string }[]>([]);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as Draft;
        if (Date.now() - draft.savedAt < 7 * 24 * 60 * 60 * 1000) {
          if (!initialCompany) setQ(draft.companyQuery || "");
          setTitle(draft.title || "");
          setBody(draft.body || "");
          setDraftRestored(!!(draft.companyQuery || draft.title || draft.body));
        } else localStorage.removeItem(DRAFT_KEY);
      }
    } catch { /* Storage may be unavailable; the form remains usable. */ }
    setDraftReady(true);
  }, [initialCompany]);

  useEffect(() => {
    if (!draftReady || state?.ok) return;
    const timer = window.setTimeout(() => {
      try {
        if (q.trim() || title.trim() || body.trim()) {
          const draft: Draft = { companyQuery: company ? company.name : q, title, body, savedAt: Date.now() };
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        } else localStorage.removeItem(DRAFT_KEY);
      } catch { /* Storage may be unavailable; the form remains usable. */ }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [q, title, body, company, draftReady, state?.ok]);

  useEffect(() => {
    if (!state?.ok) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* Ignore storage errors. */ }
  }, [state?.ok]);

  useEffect(() => {
    if (company || q.trim().length < 1) { setResults([]); return; }
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/companies?q=${encodeURIComponent(q.trim())}`, { signal: controller.signal });
        if (r.ok) setResults(await r.json());
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setResults([]);
      }
    }, 200);
    return () => { window.clearTimeout(t); controller.abort(); };
  }, [q, company]);

  useEffect(() => {
    const query = title.trim();
    if (query.length < 8) { setSimilar([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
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
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [title]);

  const pii = useMemo(() => detectPII(title + "\n" + body), [title, body]);
  const exact = results.some((r) => r.name.toLocaleLowerCase("tr") === q.trim().toLocaleLowerCase("tr"));
  const steps = [{ title: "Firma ve konu", caption: "Nerede, hangi konuda sorun yaşadın?" }, { title: "Olayı anlat", caption: "Yaşadıklarını kendi cümlelerinle yaz." }, { title: "Son kontroller", caption: "Kanıtlarını ekle, paylaşımını gözden geçir." }];
  const goNext = () => {
    if (step === 1) {
      if (!company && q.trim().length < 2) { formRef.current?.querySelector<HTMLInputElement>("[data-testid='company-search']")?.focus(); return; }
      const category = formRef.current?.querySelector("[data-testid='category-select']") as HTMLSelectElement | null;
      if (!category?.value) { formRef.current?.querySelector<HTMLInputElement>("[data-testid='category-search']")?.focus(); return; }
    }
    if (step === 2) {
      if (title.trim().length < 10) { formRef.current?.querySelector<HTMLInputElement>("input[name='title']")?.focus(); return; }
      if (body.trim().length < 50) { formRef.current?.querySelector<HTMLTextAreaElement>("textarea[name='body']")?.focus(); return; }
    }
    setStep((current) => Math.min(3, current + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const clearDraft = () => {
    setQ(""); setTitle(""); setBody(""); setCompany(initialCompany ?? null);
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* Ignore storage errors. */ }
    setDraftRestored(false);
  };

  return (
    <form ref={formRef} action={action} className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_24px_80px_-35px_rgba(15,23,42,.35)]">
      <div className="relative overflow-hidden bg-slate-950 px-5 py-7 text-white sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-rose-500/15 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-emerald-200"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Şikâyet yazma modu</span>
            <span className="text-xs text-slate-400">Güvenli paylaşım alanı</span>
          </div>
          <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">Sesini duyur.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Yaşadığın sorunu rahatça anlat. Çözüm için ilk adımı birlikte atalım.</p>
          <div className="mt-7 grid grid-cols-3 gap-2" aria-label="Şikâyet yazma adımları">
            {steps.map((item, index) => (
              <div key={item.title} className="min-w-0">
                <div className={`h-1.5 rounded-full ${step >= index + 1 ? "bg-emerald-400" : "bg-white/15"}`} />
                <p className={`mt-2 truncate text-[11px] font-bold sm:text-xs ${step === index + 1 ? "text-white" : step > index + 1 ? "text-emerald-200" : "text-slate-500"}`}>{String(index + 1).padStart(2, "0")} · {item.title}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        {draftRestored && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900"><span>✓ Önceki taslağın bu cihazda geri yüklendi.</span><button type="button" onClick={clearDraft} className="font-bold underline underline-offset-2">Taslağı sil</button></div>}
        {guestMode && <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"><b>Üyeliksiz gönderim</b><p className="mt-1 leading-6">Hesap açmadan şikâyet gönderebilirsin. E-posta adresi zorunludur; onay, ret ve yönetici mesajlarını bu adrese göndeririz. E-posta adresin herkese açık yayınlanmaz. Şikâyetin yönetici incelemesinden sonra yayımlanır.</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><label className="label" htmlFor="guest-full-name">Ad Soyad (isteğe bağlı)</label><input id="guest-full-name" name="guestName" maxLength={60} className="input" autoComplete="name" autoCapitalize="words" placeholder="Adınız ve soyadınız" /><p className="mt-1 text-xs text-slate-600">İstersen adını ve soyadını yazabilirsin. Bu bilgi herkese açık paylaşılmaz; yalnızca yönetici görür.</p></div><div><label className="label" htmlFor="guest-email">E-posta <span className="text-rose-600">*</span></label><input id="guest-email" name="guestEmail" type="email" required maxLength={120} className="input" autoComplete="email" placeholder="Bildirimler bu adrese gönderilecek" /><p className="mt-1 text-xs text-slate-600">Onay, ret ve yönetici mesajları bu adrese gönderilir. Yalnızca yönetici görür.</p></div></div></div>}

        <section hidden={step !== 1} className="space-y-5">
          <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-emerald-700">01 / Firma ve konu</p><h3 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">Hangi konuda sorun yaşadın?</h3><p className="mt-1 text-sm text-slate-500">Önce ilgili firmayı ve şikâyet kategorisini seçelim.</p></div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="label">Hangi firmayla sorun yaşadın?</label>
            {company ? <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3"><span className="font-bold text-emerald-950">{company.name}</span><button type="button" onClick={() => { setCompany(null); setQ(""); }} className="text-sm font-semibold text-slate-500 hover:text-rose-600">Değiştir</button><input type="hidden" name="companyId" value={company.id} /></div> : <div className="relative"><input value={q} onChange={(e) => setQ(e.target.value)} name="newCompany" placeholder="Firma adını yaz veya ara…" className="input bg-white py-3" autoComplete="off" data-testid="company-search" />{q.trim().length > 0 && <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl">{results.map((r) => <button type="button" key={r.id} onClick={() => setCompany(r)} className="block w-full px-4 py-3 text-left text-sm font-medium hover:bg-emerald-50">{r.name}</button>)}{!exact && q.trim().length >= 2 && <div className="border-t border-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">{guestMode ? "Listede olmayan firmalar için yönetici incelemesi gerekiyor." : <>Listede yok mu? <b>“{q.trim()}”</b> yeni firma olarak eklenebilir.</>}</div>}</div>}</div>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4"><label className="label">Şikâyet kategorisi</label><CategoryPicker categories={categories} name="categoryId" required placeholder="Kategori seç veya ara…" /></div>
        </section>

        <section hidden={step !== 2} className="space-y-5">
          <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-emerald-700">02 / Olayı anlat</p><h3 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">Ne yaşadın? Seni dinliyoruz.</h3><p className="mt-1 text-sm text-slate-500">Açık ve kronolojik anlatım, sorunun daha iyi anlaşılmasına yardımcı olur.</p></div>
          <div><label className="label">Şikâyet başlığı</label><input name="title" required minLength={10} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn. Siparişim 3 haftadır teslim edilmedi" className="input py-3 text-base" /><div className="mt-1 text-right text-xs text-slate-400">{title.length}/120 · En az 10 karakter</div>{similar.length > 0 && <aside className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3" aria-live="polite" data-testid="similar-complaints"><p className="text-sm font-bold text-sky-950">Benzer şikâyetler bulundu</p><p className="mt-1 text-xs text-sky-800">Aynı konunun tekrar açılmasını önlemek için göz atabilirsin.</p><ul className="mt-2 space-y-2">{similar.map((item) => <li key={item.id}><a href={`/sikayet/${item.id}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-sky-900 underline">{item.title}</a><span className="ml-2 text-xs text-sky-700">{item.company}</span></li>)}</ul></aside>}</div>
          <div><label className="label">Şikâyetini anlat</label><textarea name="body" required minLength={50} maxLength={5000} rows={10} value={body} onChange={(e) => setBody(e.target.value)} className="input min-h-64 resize-y bg-white p-4 text-base leading-7 placeholder:text-slate-400" placeholder={"Olay ne zaman başladı?\nNe yaşandı, firma nasıl yanıt verdi?\nŞu ana kadar neler denedin?\nFirmadan nasıl bir çözüm bekliyorsun?"} /><div className="mt-1 flex justify-between text-xs text-slate-400"><span>Detaylı ve sakin anlatım en faydalısıdır.</span><span>{body.length}/5000</span></div>{pii.length > 0 && <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" data-testid="pii-warning">⚠️ Metninde kişisel veri olabilir: <b>{pii.join(", ")}</b>. Güvenliğin için bunlar yayında otomatik gizlenecek. Mümkünse kaldır.</div>}</div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm leading-6 text-indigo-950"><b>İyi bir şikâyet için küçük ipucu</b><p className="mt-1">Tarihleri, yaşanan adımları ve firmadan beklediğin çözümü belirt. Şifre, kart bilgisi, kimlik numarası veya özel telefon numarası paylaşma.</p></div>
        </section>

        <section hidden={step !== 3} className="space-y-5">
          <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-emerald-700">03 / Son kontroller</p><h3 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">Paylaşmadan önce gözden geçir.</h3><p className="mt-1 text-sm text-slate-500">Kanıt ekleyebilir, gizlilik seçeneklerini kontrol edebilirsin.</p></div>
          {uploadsEnabled && <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h4 className="mb-1 font-bold text-slate-900">Fotoğraf veya video ekle</h4><p className="mb-3 text-xs text-slate-500">Belgelerde kişisel bilgilerini kapatmayı unutma.</p><AttachmentPicker onBusy={setUploading} maxPhotos={maxPhotos} /></div>}
          {!uploadsEnabled && <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Dosya ekleme şu anda kullanılamıyor.</div>}
          {!guestMode && <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm" data-testid="anonymous-option"><input type="checkbox" name="anonymous" defaultChecked={defaultAnonymous} className="mt-1 h-4 w-4 accent-emerald-600" /><span><b className="text-slate-900">Anonim paylaş</b><span className="mt-1 block leading-5 text-slate-500">Adın ve fotoğrafın herkese açık yerlerde görünmez; “Anonim Üye” yazar. Moderatörler hesabını görmeye devam eder.</span></span></label>}
          {guestMode && <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">Gizlilik: Üyeliksiz gönderilerin herkese açık sayfalarda daima “Anonim Üye” olarak görünür. Adın ve e-posta adresin yalnızca yönetici panelinde tutulur.</div>}
          <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600"><input type="checkbox" name="terms" required className="mt-1 h-4 w-4 accent-emerald-600" /><span>Yazdıklarımın doğru olduğunu, hakaret ve kişisel veri içermediğini; <a href="/yasal/kullanim-kosullari" target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline">Kullanım Koşulları</a>'nı kabul ettiğimi onaylıyorum. IP adresimin ve gönderim zamanımın 5651 sayılı Kanun gereği saklanacağını biliyorum.</span></label>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><p className="font-bold text-emerald-950">Gönderim sonrası ne olacak?</p><p className="mt-1 text-sm leading-6 text-emerald-900">Şikâyetin önce yönetici incelemesine gönderilir. Onaylanmadan herkese açık yayımlanmaz.</p></div>
          <Turnstile siteKey={siteKey} resetKey={state} />
          <FormMessage state={state} />
          {uploading && <p className="text-center text-sm font-semibold text-amber-600">Dosyalar yükleniyor, lütfen bekle…</p>}
          <SubmitButton disabled={uploading} className="btn-primary w-full py-4 text-base">Şikâyetimi gönder</SubmitButton>
        </section>

        {state?.error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{state.error}</div>}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <button type="button" onClick={() => setStep((current) => Math.max(1, current - 1))} disabled={step === 1} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:invisible">← Geri</button>
          <div className="text-xs text-slate-400">Adım {step} / 3</div>
          {step < 3 ? <button type="button" onClick={goNext} className="rounded-xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800">Devam et <span aria-hidden="true">→</span></button> : <button type="button" onClick={() => setStep(2)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Metnimi düzenle</button>}
        </div>
        <p className="text-center text-xs leading-5 text-slate-400">Taslağın bu cihazda otomatik saklanır. Paylaşmadan önce her şeyi tekrar kontrol edebilirsin.</p>
      </div>
    </form>
  );
}
