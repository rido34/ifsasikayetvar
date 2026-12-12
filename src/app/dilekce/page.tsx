"use client";

import { useState } from "react";
import Link from "next/link";

type FormState = {
  fullName: string; tckn: string; phone: string; email: string; address: string;
  companyName: string; companyAddress: string; city: string; subject: string; story: string;
  amount: string; purchaseDate: string; referenceNo: string;
  requestType: "refund" | "replace" | "repair" | "price_reduction" | "other";
};
const initial: FormState = {
  fullName: "", tckn: "", phone: "", email: "", address: "", companyName: "",
  companyAddress: "", city: "", subject: "", story: "", amount: "", purchaseDate: "",
  referenceNo: "", requestType: "refund",
};
const fields = "w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

export default function PetitionPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [petition, setPetition] = useState("");
  const [notice, setNotice] = useState("");
  const [mailed, setMailed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof FormState, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setPetition("");
    try {
      const response = await fetch("/api/petition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = (await response.json()) as { ok?: boolean; error?: string; petition?: string; notice?: string; mailed?: boolean };
      if (!response.ok || !data.ok || typeof data.petition !== "string") throw new Error(data.error || "Dilekçe hazırlanamadı.");
      setPetition(data.petition); setNotice(data.notice || "Dilekçe hazırlandı."); setMailed(data.mailed === true);
    } catch (e) { setError(e instanceof Error ? e.message : "Bir hata oluştu."); }
    finally { setBusy(false); }
  };
  const copy = async () => { await navigator.clipboard.writeText(petition); setNotice("Dilekçe panoya kopyalandı."); };
  const download = () => {
    sessionStorage.setItem("petitionText", petition);
    window.location.href = "/dilekce/yazdir";
  }; client";

import { useState } from "react";
import Link from "next/link";

type FormState = {
  fullName: string; tckn: string; phone: string; email: string; address: string;
  companyName: string; companyAddress: string; city: string; subject: string; story: string;
  amount: string; purchaseDate: string; referenceNo: string;
  requestType: "refund" | "replace" | "repair" | "price_reduction" | "other";
};
const initial: FormState = {
  fullName: "", tckn: "", phone: "", email: "", address: "", companyName: "",
  companyAddress: "", city: "", subject: "", story: "", amount: "", purchaseDate: "",
  referenceNo: "", requestType: "refund",
};
const fields = "w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

export default function PetitionPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [petition, setPetition] = useState("");
  const [notice, setNotice] = useState("");
  const [mailed, setMailed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof FormState, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setPetition("");
    try {
      const response = await fetch("/api/petition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = (await response.json()) as { ok?: boolean; error?: string; petition?: string; notice?: string; mailed?: boolean };
      if (!response.ok || !data.ok || typeof data.petition !== "string") throw new Error(data.error || "Dilekçe hazırlanamadı.");
      setPetition(data.petition); setNotice(data.notice || "Dilekçe hazırlandı."); setMailed(data.mailed === true);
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
    <label className="block text-sm text-slate-300">{label}{required && <span className="text-rose-400"> *</span>}
      <input className={fields + " mt-1.5"} type={type} required={required} value={form[key]} onChange={(e) => update(key, e.target.value)} placeholder={placeholder} />
    </label>
  );

  return (
    <main className="min-h-screen bg-[#080d18] px-4 py-9 text-white sm:py-14">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm text-slate-400 hover:text-white">← Ana sayfa</Link>
        <header className="mb-8 mt-5">
          <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">İFŞA ŞİKAYETVAR · TÜKETİCİ DESTEĞİ</span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Şikâyet Dilekçesi Üretici</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">Yaşadığınız sorunu kendi cümlelerinizle anlatın. Bilgileriniz resmî dilekçe taslağına dönüştürülsün.</p>
        </header>

        {!petition ? <form onSubmit={submit} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-2xl shadow-black/20 sm:p-7">
          <h2 className="mb-4 text-lg font-bold">Başvuru ve iletişim bilgileriniz</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("Ad soyad", "fullName", true)}
            {field("T.C. kimlik numarası", "tckn", false, "text", "İsteğe bağlı")}
            {field("Telefon", "phone", true, "tel")}
            {field("E-posta", "email", true, "email")}
            <div className="sm:col-span-2">{field("Adres", "address", true)}</div>
          </div>
          <h2 className="mb-4 mt-8 text-lg font-bold">Şikâyet edilen firma</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("Firma adı", "companyName", true)}
            {field("Firma adresi", "companyAddress")}
            {field("İl / İlçe", "city", true, "text", "Örn. İstanbul / Kadıköy")}
            {field("Konu", "subject", true, "text", "Uyuşmazlığın kısa özeti")}
          </div>
          <h2 className="mb-4 mt-8 text-lg font-bold">Olay ve talebiniz</h2>
          <label className="block text-sm text-slate-300">Yaşadıklarınızı anlatın <span className="text-rose-400">*</span>
            <textarea required minLength={30} value={form.story} onChange={(e) => update("story", e.target.value)} className={fields + " mt-1.5 min-h-[150px] resize-y"} placeholder="Olayları tarih sırasına göre, kendi cümlelerinizle açıklayın..." />
            <span className="mt-1 block text-xs text-slate-500">En az 30 karakter. Tarih, tutar ve yazışma bilgilerini yalnızca doğruysa ekleyin.</span>
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field("Talep tutarı (TL)", "amount", false, "text", "Örn. 4500")}
            {field("Alışveriş tarihi", "purchaseDate", false, "date")}
            {field("Fatura / sipariş numarası", "referenceNo")}
            <label className="block text-sm text-slate-300">Talep türü
              <select value={form.requestType} onChange={(e) => update("requestType", e.target.value)} className={fields + " mt-1.5"}>
                <option value="refund">Bedel iadesi</option><option value="replace">Ürün değişimi</option>
                <option value="repair">Ücretsiz onarım</option><option value="price_reduction">Bedel indirimi</option>
                <option value="other">Diğer</option>
              </select>
            </label>
          </div>
          {error && <p role="alert" className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
          <button disabled={busy} className="mt-7 w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-500 px-5 py-4 font-bold text-white shadow-lg shadow-rose-950/30 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{busy ? "Dilekçeniz hazırlanıyor..." : "Dilekçemi Hazırla"}</button>
        </form> : <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Dilekçeniz hazır</h2><span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">Taslak oluşturuldu</span></div>
          {notice && <p role="status" className={`mt-4 rounded-xl border p-3 text-sm ${mailed ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-200"}`}>{notice}</p>}
          <pre className="mt-5 max-h-[65vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-700 bg-slate-950 p-4 text-xs leading-6 text-slate-200 sm:p-6 sm:text-sm">{petition}</pre>
          <div className="mt-5 flex flex-wrap gap-3"><button onClick={copy} className="rounded-xl bg-slate-700 px-5 py-3 text-sm font-bold hover:bg-slate-600">Kopyala</button><button onClick={download} className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-500">PDF İndir</button><button onClick={() => { setPetition(""); setNotice(""); }} className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800">Yeni dilekçe</button></div>
          <p className="mt-5 text-sm text-slate-400">Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz.</p>
        </section>}
        <p className="mt-6 text-center text-xs leading-5 text-slate-500">Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz. Göndermeden önce bilgilerinizi ve belgelerinizi kontrol edin.</p>
      </div>
    </main>
  );
}
