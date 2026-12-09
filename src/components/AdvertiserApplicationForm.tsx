"use client";

import { useState } from "react";

export default function AdvertiserApplicationForm() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [done,setDone]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form=event.currentTarget;
    const payload=Object.fromEntries(new FormData(form).entries());
    try {
      const response=await fetch("/api/reklam-basvuru",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json() as {error?:string};
      if(!response.ok) throw new Error(result.error || "Başvuru gönderilemedi.");
      setDone(true);
      setMessage("Başvurunuz alındı. Ekibimiz sizinle iletişime geçecek.");
      form.reset();
    } catch(error) {
      setMessage(error instanceof Error ? error.message : "Başvuru gönderilemedi.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
    <label className="text-sm font-semibold">Firma / marka adı<input required name="company" maxLength={120} className="input mt-1" /></label>
    <label className="text-sm font-semibold">Yetkili kişi<input required name="contactName" maxLength={100} className="input mt-1" /></label>
    <label className="text-sm font-semibold">E-posta<input required type="email" name="email" maxLength={180} className="input mt-1" /></label>
    <label className="text-sm font-semibold">Telefon<input name="phone" maxLength={40} className="input mt-1" /></label>
    <label className="text-sm font-semibold sm:col-span-2">Web sitesi<input name="website" type="url" placeholder="https://..." className="input mt-1" /></label>
    <label className="text-sm font-semibold sm:col-span-2">İlgilendiğiniz reklam alanı<select name="requestedPlacement" className="input mt-1"><option value="Tüm sayfalar">Tüm sayfalar</option><option value="Ana sayfa">Ana sayfa</option><option value="Masaüstü yan reklam">Masaüstü yan reklam</option><option value="Video reklam">Video reklam</option><option value="Diğer / görüşelim">Diğer / görüşelim</option></select></label>
    <label className="text-sm font-semibold sm:col-span-2">Kampanya ve reklam hedefiniz<textarea required name="message" minLength={10} maxLength={2000} rows={4} className="input mt-1" placeholder="Markanızı, hedef kitlenizi ve düşündüğünüz kampanyayı anlatın." /></label>
    <div className="sm:col-span-2 flex flex-wrap items-center gap-3"><button disabled={busy || done} className="btn-primary">{busy ? "Gönderiliyor…" : done ? "Başvuru alındı" : "Reklam başvurusunu gönder"}</button>{message && <p role="status" className="text-sm font-semibold text-slate-600">{message}</p>}</div>
  </form>;
}
