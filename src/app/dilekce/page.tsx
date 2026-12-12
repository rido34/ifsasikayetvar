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
const fields = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-100";

export default function PetitionPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [petition, setPetition] = useState("");
  const [notice, setNotice] = useState("");
  const [mailed, setMailed] = useState<boolean | null>(null);
  const [mailError, setMailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof FormState, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setPetition(""); setMailError("");
    try {
      const response = await fetch("/api/petition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = (await response.json()) as { ok?: boolean; error?: string; petition?: string; notice?: string; mailed?: boolean; mailError?: string | null };
      if (!response.ok || !data.ok || typeof data.petition !== "string") throw new Error(data.error || "Dilekçe hazırlanamadı.");
      setPetition(data.petition); setNotice(data.notice || "Dilekçe hazırlandı."); setMailed(data.mailed === true); setMailError(typeof data.mailError === "string" ? data.mailError : "");
    } catch (e) { setError(e instanceof Error ? e.message : "Bir hata oluştu."); }
    finally { setBusy(false); }
  };
  const copy = async () => { await navigator.clipboard.writeText(petition); setNotice("Dilekçe panoya kopyalandı."); };
  const download = () => {
    const blob = new Blob(["\\uFEFF", petition], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "tuketici-hakem-heyeti-dilekcesi.txt"; link.click(); URL.revokeObjectURL(url);
  };
  const field = (label: string, key: keyof FormState, required = false, type = "text", placeholder = "") => (
    <label className="block text-sm font-semibold text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}
      <input className={fields + " mt-1.5"} type={type} required={required} value={form[key]} onChange={(e) => update(key, e.target.value)} placeholder={placeholder} />
    </label>
  );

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
          <div className="mx-auto mt-7 grid max-w-3xl grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 sm:gap-4" aria-label="Dilekçe hazırlama adımları">
            <div className="rounded-2xl border border-rose-100 bg-white/90 p-3 shadow-sm"><span className="mx-auto grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-lg">✍️</span><span className="mt-2 block text-xs font-bold text-slate-800 sm:text-sm">1. Derdinizi yazın</span></div>
            <span aria-hidden="true" className="text-lg font-bold text-rose-300">→</span>
            <div className="rounded-2xl border border-amber-100 bg-white/90 p-3 shadow-sm"><span className="mx-auto grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-lg">📄</span><span className="mt-2 block text-xs font-bold text-slate-800 sm:text-sm">2. Dilekçeniz hazırlanır</span></div>
            <span aria-hidden="true" className="text-lg font-bold text-rose-300">→</span>
            <div className="rounded-2xl border border-emerald-100 bg-white/90 p-3 shadow-sm"><span className="mx-auto grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-lg">✉️</span><span className="mt-2 block text-xs font-bold text-slate-800 sm:text-sm">3. E-postanıza gelir</span></div>
          </div>
        </header>

        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["🔒", "Bilgileriniz gizli tutulur"],
            ["⚡", "2 dakikada hazır"],
            ["📄", "PDF olarak indirilebilir"],
            ["✉️", "E-postanıza gönderilir"],
          ].map(([icon, label]) => <div key={label} className="flex items-center gap-2 rounded-xl border border-white bg-white/85 px-3 py-3 text-xs font-semibold text-slate-700 shadow-sm"><span className="text-base">{icon}</span><span>{label}</span></div>)}
        </div>

        {!petition ? <form onSubmit={submit} className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_24px_80px_-35px_rgba(15,23,42,.28)]">
          <div className="relative overflow-hidden bg-gradient-to-r from-[#07090e] via-[#151827] to-[#31202a] px-5 py-6 text-white sm:px-8 sm:py-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-64 w-64 rounded-full bg-rose-500/20 blur-3xl" />
            <div className="relative"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-rose-200">Ücretsiz tüketici desteği</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Birlikte doğru şekilde anlatalım.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Yıldızlı alanları doldurun. Bilgileriniz dilekçe taslağınızı hazırlamak için kullanılır.</p></div>
          </div>
          <div className="space-y-8 px-4 py-6 sm:px-8 sm:py-8">
            <section>
              <div className="mb-4"><h2 className="text-lg font-extrabold text-slate-900">1. Sizin bilgileriniz</h2><p className="mt-1 text-sm text-slate-500">Size ulaşılabilmesi ve başvurunun doğru hazırlanması için iletişim bilgilerinizi yazın.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("Ad soyad", "fullName", true)}
                {field("T.C. kimlik numarası", "tckn", false, "text", "İsteğe bağlı")}
                {field("Telefon", "phone", true, "tel")}
                {field("E-posta", "email", true, "email")}
                <div className="sm:col-span-2">{field("Adres", "address", true)}</div>
              </div>
            </section>
            <section className="border-t border-slate-100 pt-7">
              <div className="mb-4"><h2 className="text-lg font-extrabold text-slate-900">2. Şikayet edilen firma</h2><p className="mt-1 text-sm text-slate-500">Sorunu yaşadığınız işletmeyi ve uyuşmazlığın konusunu belirtin.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("Firma adı", "companyName", true)}
                {field("Firma adresi", "companyAddress")}
                {field("İl / İlçe", "city", true, "text", "Örn. İstanbul / Kadıköy")}
                {field("Konu", "subject", true, "text", "Uyuşmazlığın kısa özeti")}
              </div>
            </section>
            <section className="border-t border-slate-100 pt-7">
              <div className="mb-4"><h2 className="text-lg font-extrabold text-slate-900">3. Yaşadığınız sorun</h2><p className="mt-1 text-sm text-slate-500">Olayı tarih sırasına göre, mümkün olduğunca açık ve kendi cümlelerinizle anlatın.</p></div>
              <label className="block text-sm font-semibold text-slate-700">Derdinizi anlatın <span className="text-rose-600">*</span>
                <textarea required minLength={30} value={form.story} onChange={(e) => update("story", e.target.value)} className={fields + " mt-1.5 min-h-[170px] resize-y leading-6"} placeholder="Örn: 3 Ocak'ta telefon aldım, iki gün sonra ekranı bozuldu. Firmaya yazdım, cevap vermediler, paramı geri istiyorum." />
                <span className="mt-1 block text-xs font-normal text-slate-500">En az 30 karakter. Tarih, tutar ve yazışma bilgilerini yalnızca doğruysa ekleyin.</span>
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {field("Talep tutarı (TL)", "amount", false, "text", "Örn. 4500")}
                {field("Alışveriş tarihi", "purchaseDate", false, "date")}
                {field("Fatura / sipariş numarası", "referenceNo")}
                <label className="block text-sm font-semibold text-slate-700">Talep türü
                  <select value={form.requestType} onChange={(e) => update("requestType", e.target.value)} className={fields + " mt-1.5"}>
                    <option value="refund">Bedel iadesi</option><option value="replace">Ürün değişimi</option>
                    <option value="repair">Ücretsiz onarım</option><option value="price_reduction">Bedel indirimi</option>
                    <option value="other">Diğer</option>
                  </select>
                </label>
              </div>
            </section>
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">{error}</p>}
            <div className="pt-1 text-center">
              <button disabled={busy} className="petition-submit relative inline-flex min-h-14 w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-red-700 via-red-600 to-rose-500 px-6 py-4 text-base font-extrabold text-white shadow-lg transition hover:scale-[1.02] hover:brightness-110 disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-72">
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border border-rose-100/60 opacity-40 animate-ping motion-reduce:animate-none" />
                <span className="relative">{busy ? "Dilekçeniz hazırlanıyor..." : "Dilekçemi Hazırla"} <span aria-hidden="true">→</span></span>
              </button>
              <p className="mt-2 text-xs font-medium text-slate-500">Ortalama 2 dakika · Ücretsiz</p>
            </div>
          </div>
        </form> : <section className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-xl sm:p-7">
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50 p-4 text-center"><h2 className="text-xl font-black text-emerald-900 sm:text-2xl">🎉 Dilekçeniz hazır!</h2><p className="mt-1 text-sm text-emerald-800">Taslağınızı kontrol edebilir, kopyalayabilir veya indirebilirsiniz.</p></div>
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold text-slate-900">Dilekçe taslağı</h3><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Taslak oluşturuldu</span></div>
          {notice && <p role="status" className={"mt-4 rounded-xl border p-3 text-sm " + (mailed ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800")}>{notice}</p>}
          {mailed === false && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">E-posta gönderilemedi: {mailError || "Gönderim sağlayıcısı ayrıntılı hata döndürmedi."}</p>}
          <pre className="mt-5 max-h-[65vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-800 sm:p-6 sm:text-sm">{petition}</pre>
          <div className="mt-5 flex flex-wrap gap-3"><button onClick={copy} className="rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white hover:bg-slate-700">Kopyala</button><button onClick={download} className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-500">Metin olarak indir</button><button onClick={() => { setPetition(""); setNotice(""); setMailError(""); setMailed(null); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Yeni dilekçe</button></div>
          <p className="mt-5 text-sm text-slate-500">Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz.</p>
        </section>}
        <footer className="mt-6 text-center text-xs leading-6 text-slate-500">
          <p>Bu dilekçe bir taslaktır, hukuki danışmanlık niteliği taşımaz.</p>
          <Link href="/blog" className="font-semibold text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-800">Dilekçe nasıl verilir? Rehberi okuyun</Link>
        </footer>
      </div>
      <style jsx global>{'
        @keyframes petition-submit-glow { 0%,100% { box-shadow: 0 8px 24px rgba(220,38,38,.22); } 50% { box-shadow: 0 10px 32px rgba(220,38,38,.42), 0 0 26px rgba(220,38,38,.14); } }
        .petition-submit { animation: petition-submit-glow 2.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .petition-submit, .petition-submit > span:first-child { animation: none !important; } }
      '}</style>
    </main>
  );
}
