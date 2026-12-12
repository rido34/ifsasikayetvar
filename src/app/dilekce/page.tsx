"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type FormState = {
  fullName: string; tckn: string; phone: string; email: string; address: string;
  companyName: string; companyAddress: string; city: string; subject: string; story: string;
  amount: string; purchaseDate: string; referenceNo: string;
  requestType: "refund" | "replace" | "repair" | "price_reduction" | "other";
};
type Evidence = { key: string; name: string; size: number; type: string };
const initial: FormState = {
  fullName: "", tckn: "", phone: "", email: "", address: "", companyName: "",
  companyAddress: "", city: "", subject: "", story: "", amount: "", purchaseDate: "",
  referenceNo: "", requestType: "refund",
};
const fields = "input w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-100";
const steps = ["Kimsiniz?", "Hangi firmayla sorun yaşadınız?", "Ne yaşadınız?", "Belgeleriniz", "Gözden geçir ve gönder"];
const MAX_FILE = 5 * 1024 * 1024;
const MAX_TOTAL = 10 * 1024 * 1024;
const fmt = (n: number) => (n / 1024 / 1024).toFixed(2) + " MB";

export default function PetitionPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [step, setStep] = useState(1);
  const [petition, setPetition] = useState("");
  const [notice, setNotice] = useState("");
  const [mailed, setMailed] = useState<boolean | null>(null);
  const [mailError, setMailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [companyQuery, setCompanyQuery] = useState("");
  const [companies, setCompanies] = useState<{id:string;name:string}[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [ownerKey] = useState(() => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const update = (key: keyof FormState, value: string) => setForm(old => ({ ...old, [key]: value }));
  const totalSize = evidence.reduce((n, f) => n + f.size, 0);

  useEffect(() => {
    const q = companyQuery.trim();
    if (q.length < 1 || form.companyName === q) { setCompanies([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const r = await fetch("/api/companies?q=" + encodeURIComponent(q), { signal: controller.signal });
        if (r.ok) setCompanies(await r.json());
      } catch { setCompanies([]); }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [companyQuery, form.companyName]);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const validTckn = /^\d{11}$/.test(form.tckn);
  const validPhone = /^\d{10,}$/.test(form.phone);
  const errors = useMemo(() => {
    const e: string[] = [];
    if (step === 1) {
      if (!form.fullName.trim()) e.push("Ad soyad zorunludur.");
      if (!validTckn) e.push("T.C. Kimlik No 11 rakam olmalıdır.");
      if (!validPhone) e.push("Telefon en az 10 rakam olmalıdır.");
      if (!validEmail) e.push("Geçerli bir e-posta girin.");
      if (!form.address.trim()) e.push("Adres zorunludur.");
    } else if (step === 2) {
      if (!form.companyName.trim()) e.push("Firma adı zorunludur.");
      if (!form.city.trim()) e.push("İl / İlçe zorunludur.");
    } else if (step === 3) {
      if (!form.subject.trim()) e.push("Konu zorunludur.");
      if (form.story.trim().length < 30) e.push("Açıklama en az 30 karakter olmalıdır.");
      if (form.amount.trim() && !(Number(form.amount.replace(",", ".")) > 0)) e.push("Tutar 0'dan büyük olmalıdır.");
    }
    return e;
  }, [step, form, validTckn, validPhone, validEmail]);

  const next = () => {
    setError("");
    if (errors.length) { setError(errors[0]); return; }
    setStep(s => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => { setStep(s => Math.max(1, s - 1)); setError(""); window.scrollTo({top:0,behavior:"smooth"}); };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    const chosen = Array.from(files);
    if (evidence.length + chosen.length > 5) { setError("En fazla 5 belge yükleyebilirsiniz."); return; }
    const incoming = chosen.reduce((n,f)=>n+f.size,0);
    if (totalSize + incoming > MAX_TOTAL) { setError("Belgelerin toplam boyutu 10 MB'ı aşamaz."); return; }
    for (const file of chosen) {
      const allowed = ["image/jpeg","image/png","application/pdf"];
      if (!allowed.includes(file.type)) { setError(file.name + ": Yalnızca JPG, PNG veya PDF yükleyebilirsiniz."); return; }
      if (file.size <= 0 || file.size > MAX_FILE) { setError(file.name + ": Her dosya en fazla 5 MB olmalıdır."); return; }
    }
    setUploading(true);
    try {
      const added: Evidence[] = [];
      for (const file of chosen) {
        const data = new FormData(); data.append("file", file);
        const response = await fetch("/api/petition/evidence", { method: "POST", headers: { "x-petition-owner": ownerKey }, body: data });
        const result: unknown = await response.json().catch(() => null);
        const resultRecord = result && typeof result === "object" ? result as Record<string, unknown> : {};
        if (!response.ok || resultRecord.ok !== true) {
          throw new Error(typeof resultRecord.error === "string" ? resultRecord.error : file.name + " yüklenemedi.");
        }
        if (typeof resultRecord.key !== "string" || typeof resultRecord.name !== "string" || typeof resultRecord.size !== "number" || typeof resultRecord.type !== "string") {
          throw new Error(file.name + ": Sunucudan geçersiz dosya yanıtı geldi.");
        }
        added.push({ key: resultRecord.key, name: resultRecord.name, size: resultRecord.size, type: resultRecord.type });
      }
      setEvidence(old => [...old, ...added]);
    } catch (e) { setError(e instanceof Error ? e.message : "Belge yüklenemedi."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const removeEvidence = async (file: Evidence) => {
    try {
      await fetch("/api/petition/evidence", { method: "DELETE", headers: { "Content-Type": "application/json", "x-petition-owner": ownerKey }, body: JSON.stringify({ key: file.key }) });
      setEvidence(old => old.filter(f => f.key !== file.key));
    } catch { setError("Belge kaldırılamadı."); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setPetition(""); setMailError("");
    try {
      const response = await fetch("/api/petition", { method: "POST", headers: { "Content-Type": "application/json", "x-petition-owner": ownerKey }, body: JSON.stringify({ ...form, evidence: evidence.map(f => f.name), evidenceFiles: evidence.map(f => f.key) }) });
      const data: unknown = await response.json().catch(() => null);
      const dataRecord = data && typeof data === "object" ? data as Record<string, unknown> : {};
      if (!response.ok || dataRecord.ok !== true || typeof dataRecord.petition !== "string") {
        throw new Error(typeof dataRecord.error === "string" ? dataRecord.error : "Dilekçe hazırlanamadı.");
      }
      setPetition(dataRecord.petition);
      setNotice(typeof dataRecord.notice === "string" ? dataRecord.notice : "Dilekçe hazırlandı.");
      setMailed(dataRecord.mailed === true);
      setMailError(typeof dataRecord.mailError === "string" ? dataRecord.mailError : "");
    } catch (e) { setError(e instanceof Error ? e.message : "Bir hata oluştu."); }
    finally { setBusy(false); }
  };
  const copy = async () => { await navigator.clipboard.writeText(petition); setNotice("Dilekçe panoya kopyalandı."); };
  const download = () => {
    const blob = new Blob(["\uFEFF", petition], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "tuketici-hakem-heyeti-dilekcesi.txt"; link.click(); URL.revokeObjectURL(url);
  };
  const field = (label: string, key: keyof FormState, required = false, type = "text", placeholder = "") => (
    <label className="block text-sm font-semibold text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}
      <input className={fields + " mt-1.5"} type={type} required={required} value={form[key]} onChange={e => update(key, e.target.value)} placeholder={placeholder} />
    </label>
  );
  const summary = (label: string, value: string) => <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-900">{value || "Belirtilmedi"}</p></div>;

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,.12),transparent_38%),radial-gradient(ellipse_at_85%_35%,rgba(244,63,94,.10),transparent_36%),linear-gradient(135deg,#f8fafc,#fff7f7_55%,#f1f5f9)] px-3 py-7 text-slate-900 sm:px-5 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-40 h-72 w-72 rounded-full bg-emerald-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 top-1/3 h-80 w-80 rounded-full bg-rose-200/35 blur-3xl" />
      <div className="relative mx-auto max-w-4xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-rose-700">← Ana sayfaya dön</Link>
        <header className="mb-7 mt-6 text-center sm:mb-9">
          <span className="inline-flex rounded-full border border-rose-200 bg-white/80 px-3 py-1.5 text-[10px] font-extrabold tracking-[.16em] text-rose-700 shadow-sm">İFŞA ŞİKAYETVAR · TÜKETİCİ DESTEĞİ</span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">Hakkınızı Arayın</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">Derdinizi kendi cümlelerinizle anlatın. Gerisini biz resmî dilekçeye çevirelim. Ücretsiz, üyelik gerekmez.</p>
        </header>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["🔒 Bilgileriniz gizli tutulur","⚡ 2 dakikada hazır","📄 PDF olarak indirilebilir","✉️ E-postanıza gönderilir"].map(v => <div key={v} className="rounded-xl border border-white bg-white/85 px-3 py-3 text-center text-xs font-semibold text-slate-700 shadow-sm">{v}</div>)}
        </div>

        {!petition ? <form onSubmit={submit} className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_24px_80px_-35px_rgba(15,23,42,.28)]">
          <div className="relative overflow-hidden bg-slate-950 px-5 py-7 text-white sm:px-8 sm:py-9">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-64 w-64 rounded-full bg-rose-500/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-rose-200">● Dilekçe hazırlama modu</span><span className="text-xs text-slate-400">Güvenli alan</span></div>
              <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">{steps[step-1]}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{["Dilekçenizde bu bilgiler yer alacak. Kimseyle paylaşılmaz.","Sorun yaşadığınız işletmeyi ve başvuracağınız heyetin yerini belirtin.","Kendi cümlelerinizle yazın, gerisini biz düzenleriz.","Belgelerinizi güvenli şekilde ekleyebilirsiniz.","Bilgilerinizi son kez kontrol edin ve dilekçenizi hazırlayın."][step-1]}</p>
              <div className="mt-7 grid grid-cols-5 gap-2" aria-label="Dilekçe adımları">
                {steps.map((label,i) => <div key={label} className="min-w-0"><div className={"flex h-8 w-8 items-center justify-center rounded-full text-xs font-black transition " + (step===i+1 ? "bg-rose-600 text-white ring-4 ring-rose-500/20" : step>i+1 ? "bg-emerald-400 text-slate-950" : "bg-white/15 text-slate-400")}>{step>i+1 ? "✓" : i+1}</div><div className={"mt-2 h-1.5 rounded-full " + (step>=i+1 ? "bg-rose-400" : "bg-white/15")} /><p className={"mt-2 hidden truncate text-[10px] font-bold sm:block " + (step===i+1 ? "text-white" : step>i+1 ? "text-emerald-200" : "text-slate-500")}>{label}</p></div>)}
              </div>
            </div>
          </div>
          <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
            {step===1 && <section className="space-y-5"><div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-rose-700">01 / Başvurucu</p><h3 className="mt-1 text-xl font-extrabold sm:text-2xl">Kimsiniz?</h3></div><div className="grid gap-4 sm:grid-cols-2">{field("Ad Soyad","fullName",true)}{field("T.C. Kimlik No","tckn",true,"text","11 haneli kimlik numarası")}{field("Telefon","phone",true,"tel","Sadece rakam")}{field("E-posta","email",true,"email")}{<div className="sm:col-span-2">{field("Adres","address",true)}</div>}</div><p className="text-xs text-slate-500">Dilekçenizde bu bilgiler yer alacak. Kimseyle paylaşılmaz.</p></section>}
            {step===2 && <section className="space-y-5"><div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-rose-700">02 / Firma bilgileri</p><h3 className="mt-1 text-xl font-extrabold sm:text-2xl">Hangi firmayla sorun yaşadınız?</h3></div><div className="grid gap-4 sm:grid-cols-2"><div className="relative"><label className="block text-sm font-semibold text-slate-700">Firma adı <span className="text-rose-600">*</span><input className={fields+" mt-1.5"} value={form.companyName} onChange={e=>{update("companyName",e.target.value);setCompanyQuery(e.target.value);}} autoComplete="off" required placeholder="Firma adını yazın" /></label>{companies.length>0 && <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl">{companies.map(c=><button key={c.id} type="button" onClick={()=>{update("companyName",c.name);setCompanyQuery(c.name);setCompanies([]);}} className="block w-full px-4 py-3 text-left text-sm font-medium hover:bg-rose-50">{c.name}</button>)}</div>}</div>{field("Firma adresi","companyAddress")}{field("İl / İlçe (heyet)","city",true,"text","Örn. İstanbul / Kadıköy")}</div></section>}
            {step===3 && <section className="space-y-5"><div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-rose-700">03 / Uyuşmazlık</p><h3 className="mt-1 text-xl font-extrabold sm:text-2xl">Ne yaşadınız?</h3><p className="mt-1 text-sm text-slate-500">Kendi cümlelerinizle yazın, gerisini biz düzenleriz.</p></div>{field("Konu","subject",true,"text","Uyuşmazlığın kısa özeti")}<label className="block text-sm font-semibold text-slate-700">Derdinizi anlatın <span className="text-rose-600">*</span><textarea required minLength={30} value={form.story} onChange={e=>update("story",e.target.value)} className={fields+" mt-1.5 min-h-[220px] resize-y leading-6"} placeholder="Örn: 3 Ocak'ta telefon aldım, iki gün sonra ekranı bozuldu. Firmaya yazdım, cevap vermediler, paramı geri istiyorum."/><span className="mt-1 block text-xs font-normal text-slate-500">{form.story.trim().length}/30 karakter (en az 30)</span></label><div className="grid gap-4 sm:grid-cols-2">{field("Talep tutarı (TL)","amount",false,"number","0'dan büyük")}{field("Alışveriş tarihi","purchaseDate",false,"date")}{field("Fatura / Sipariş no","referenceNo")}<label className="block text-sm font-semibold text-slate-700">Talep tipi<select value={form.requestType} onChange={e=>update("requestType",e.target.value)} className={fields+" mt-1.5"}><option value="refund">Bedel iadesi</option><option value="replace">Ürün değişimi</option><option value="repair">Ücretsiz onarım</option><option value="price_reduction">Bedel indirimi</option><option value="other">Diğer</option></select></label></div></section>}
            {step===4 && <section className="space-y-5"><div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-rose-700">04 / Destekleyici belgeler</p><h3 className="mt-1 text-xl font-extrabold sm:text-2xl">Belgeleriniz (isteğe bağlı)</h3><p className="mt-1 text-sm text-slate-500">JPG, PNG veya PDF · En fazla 5 dosya · Her biri 5 MB · Toplam 10 MB</p></div><input ref={fileRef} type="file" multiple accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onChange={e=>void uploadFiles(e.target.files)} className="block w-full rounded-xl border border-dashed border-rose-300 bg-rose-50/50 p-4 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-rose-600 file:px-3 file:py-2 file:font-bold file:text-white"/><div className="space-y-2">{evidence.map(file=><div key={file.key} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-rose-50 text-lg">📄</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{file.name}</p><p className="text-xs text-slate-500">{fmt(file.size)}</p></div><button type="button" onClick={()=>void removeEvidence(file)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">Kaldır</button></div>)}</div><p className="text-xs text-slate-500">{evidence.length}/5 dosya · {fmt(totalSize)} / 10 MB</p>{uploading && <p className="text-sm font-semibold text-amber-700">Belgeler yükleniyor…</p>}</section>}
            {step===5 && <section className="space-y-5"><div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-rose-700">05 / Son kontrol</p><h3 className="mt-1 text-xl font-extrabold sm:text-2xl">Gözden geçir ve gönder</h3><p className="mt-1 text-sm text-slate-500">Dilekçenizde yer alacak bilgileri kontrol edin.</p></div><div className="grid gap-2 sm:grid-cols-2">{summary("Ad Soyad",form.fullName)}{summary("T.C. Kimlik No",form.tckn)}{summary("Telefon",form.phone)}{summary("E-posta",form.email)}{summary("Adres",form.address)}{summary("Firma",form.companyName)}{summary("Firma adresi",form.companyAddress)}{summary("İl / İlçe (heyet)",form.city)}{summary("Konu",form.subject)}{summary("Talep tutarı",form.amount ? form.amount+" TL" : "")}{summary("Alışveriş tarihi",form.purchaseDate)}{summary("Fatura / Sipariş no",form.referenceNo)}{summary("Talep tipi",({refund:"Bedel iadesi",replace:"Ürün değişimi",repair:"Ücretsiz onarım",price_reduction:"Bedel indirimi",other:"Diğer"} as Record<string,string>)[form.requestType])}</div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-bold uppercase text-slate-500">Yaşadığınız sorun</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{form.story}</p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p className="font-bold text-slate-800">Belgeler ({evidence.length})</p>{evidence.length ? evidence.map(f=><p key={f.key} className="mt-1 text-sm text-slate-600">📎 {f.name} · {fmt(f.size)}</p>) : <p className="mt-1 text-sm text-slate-500">Belge eklenmedi.</p>}</div><button disabled={busy||uploading} className="petition-submit relative inline-flex min-h-14 w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-red-700 via-red-600 to-rose-500 px-6 py-4 text-base font-extrabold text-white shadow-lg transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-60">{busy?"Dilekçeniz hazırlanıyor...":"Dilekçemi Hazırla →"}</button><p className="text-center text-xs text-slate-500">Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz.</p></section>}
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">{error}</p>}
            {step!==5 && <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5"><button type="button" onClick={back} disabled={step===1} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:invisible">← Geri</button><span className="text-xs text-slate-400">Adım {step} / 5</span><button type="button" onClick={next} disabled={uploading} className="rounded-xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50">Devam et →</button></div>}
            {step===5 && <div className="flex justify-start border-t border-slate-100 pt-5"><button type="button" onClick={back} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600">← Geri</button></div>}
          </div>
        </form> : <section className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-xl sm:p-7"><div className="mb-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50 p-4 text-center"><h2 className="text-xl font-black text-emerald-900 sm:text-2xl">🎉 Dilekçeniz hazır!</h2><p className="mt-1 text-sm text-emerald-800">Taslağınızı kontrol edebilir, kopyalayabilir veya indirebilirsiniz.</p></div><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold text-slate-900">Dilekçe taslağı</h3><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Taslak oluşturuldu</span></div>{notice&&<p role="status" className={"mt-4 rounded-xl border p-3 text-sm "+(mailed?"border-emerald-200 bg-emerald-50 text-emerald-800":"border-rose-200 bg-rose-50 text-rose-800")}>{notice}</p>}{mailed===false&&<p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">E-posta gönderilemedi: {mailError||"Gönderim sağlayıcısı ayrıntılı hata döndürmedi."}</p>}<pre className="mt-5 max-h-[65vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-800 sm:p-6 sm:text-sm">{petition}</pre><div className="mt-5 flex flex-wrap gap-3"><button onClick={copy} className="rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white">Kopyala</button><button onClick={download} className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white">Metin olarak indir</button><button onClick={()=>{setPetition("");setNotice("");setMailError("");setMailed(null);setStep(1);setForm(initial);setEvidence([]);}} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">Yeni dilekçe</button></div></section>}
        <footer className="mt-6 text-center text-xs leading-6 text-slate-500"><p>Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz.</p><Link href="/blog" className="font-semibold text-rose-700 underline decoration-rose-300 underline-offset-4">Dilekçe nasıl verilir? Rehberi okuyun</Link></footer>
      </div>
      <style jsx global>{`
        @keyframes petition-submit-glow { 0%,100% { box-shadow: 0 8px 24px rgba(220,38,38,.22); } 50% { box-shadow: 0 10px 32px rgba(220,38,38,.42), 0 0 26px rgba(220,38,38,.14); } }
        .petition-submit { animation: petition-submit-glow 2.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .petition-submit { animation: none !important; } }
      `}</style>
    </main>
  );
}
