"use client";

import { useState } from "react";
import { saveAdCampaign, deleteAdCampaign } from "@/app/actions/ads";
import { normalizeAdMediaUrl } from "@/lib/ad-media";

type Campaign = {
  id:string; slot:string; title:string; mediaType:string; priority:number;
  startAt:string|null; endAt:string|null; enabled:boolean;
  imageUrl?:string; videoUrl?:string;
};

const slots = [
  ["home-top","Ana sayfa · Üst"],["home-middle","Ana sayfa · Orta"],["home-bottom","Ana sayfa · Alt"],
  ["global-left","Ana sayfa · Sol yan"],["global-right","Ana sayfa · Sağ yan"],
  ["packages-top","Paketler · Üst"],["packages-bottom","Paketler · Alt"],
  ["contact-bottom","İletişim · Tek alan"],["help-bottom","Yardım · Tek alan"],["legal-bottom","Yasal · Tek alan"],
];

export default function AdCampaignManager({ campaigns }: { campaigns:Campaign[] }) {
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [preview,setPreview]=useState<{kind:"image"|"video";url:string}|null>(null);

 async function upload(file:File,form:HTMLFormElement,kind:"image"|"video") {
  if(!file) return;
  const limit=kind==="video"?25*1024*1024:5*1024*1024;
  if(file.size>limit){setMessage(kind==="video"?"Video en fazla 25 MB olabilir.":"Görsel en fazla 5 MB olabilir.");return;}
  setBusy(true);setMessage("");
  try {
   const body=new FormData();body.set("file",file);
   const endpoint=kind==="video"?"/api/admin/reklam-video-yukle":"/api/admin/reklam-yukle";
   const response=await fetch(endpoint,{method:"POST",body});
   const result=await response.json() as {error?:string;url?:string};
   if(!response.ok||!result.url) throw new Error(result.error||"Dosya yüklenemedi.");
   const field=form.elements.namedItem(kind==="video"?"videoUrl":"imageUrl") as HTMLInputElement|null;
   if(!field) throw new Error("Reklam medya alanı bulunamadı.");
   field.value=result.url;
   const type=form.elements.namedItem("mediaType") as HTMLSelectElement|null;
   if(type) type.value=kind;
   setPreview({kind,url:result.url});
   setMessage(kind==="video"?"Video kampanyaya eklendi. Kaydettiğinde kullanılacak.":"Görsel kampanyaya eklendi. Kaydettiğinde kullanılacak.");
  } catch(error) {
   setMessage(error instanceof Error?error.message:"Yükleme başarısız.");
  } finally {setBusy(false);}
 }

 return <section className="card mt-8 p-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">VIP kampanyalar</p><h2 className="mt-1 text-xl font-black">Reklam rotasyonu ve zamanlama</h2><p className="mt-1 text-sm text-slate-500">Her kampanya kendi görseliyle belirli bir alana bağlanır. Aynı alandaki aynı öncelikli kampanyalar sırayla gösterilir.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{campaigns.length} kampanya</span></div>
  <details className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
   <summary className="cursor-pointer text-sm font-extrabold text-slate-800">+ Yeni reklam kampanyası oluştur</summary>
   <div className="mt-4">
  <form action={saveAdCampaign} className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
   <label className="text-sm font-semibold">Yayın alanı<select className="input mt-1" name="slot">{slots.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className="text-sm font-semibold">Reklam türü<select className="input mt-1" name="mediaType" defaultValue="image"><option value="image">Görsel</option><option value="video">Video</option><option value="text">Metin</option></select></label>
   <label className="text-sm font-semibold">Başlık<input className="input mt-1" name="title" maxLength={80} /></label>
   <label className="text-sm font-semibold">Öncelik (1–100)<input className="input mt-1" name="priority" type="number" min="1" max="100" defaultValue="50" /></label>
   <label className="text-sm font-semibold md:col-span-2">Açıklama<input className="input mt-1" name="bodyText" maxLength={240} /></label>
   <label className="text-sm font-semibold md:col-span-2">Görsel yükle (en fazla 5 MB)<input className="input mt-1" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void upload(file,e.currentTarget.form!,"image");}} /></label>
   <label className="text-sm font-semibold md:col-span-2">Görsel URL<input className="input mt-1" name="imageUrl" type="text" inputMode="url" placeholder="Görsel yükleyince otomatik dolar veya https:// adresi girin" /></label>
   <label className="text-sm font-semibold md:col-span-2">Video yükle (en fazla 25 MB)<input className="input mt-1" type="file" accept="video/mp4,video/quicktime,video/webm" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void upload(file,e.currentTarget.form!,"video");}} /></label>
   <label className="text-sm font-semibold md:col-span-2">Video URL<input className="input mt-1" name="videoUrl" type="text" inputMode="url" placeholder="Video yükleyince otomatik dolar veya https:// adresi girin" /></label>
   {preview&&<div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-3"><p className="mb-2 text-xs font-bold text-slate-500">KAMPANYA ÖNİZLEMESİ</p>{preview.kind==="video"?<video src={preview.url} controls muted playsInline className="max-h-64 w-full rounded-lg"/>:<img src={preview.url} alt="Kampanya görseli önizlemesi" className="max-h-64 w-full rounded-lg object-contain"/>}</div>}
   <label className="text-sm font-semibold md:col-span-2">Hedef bağlantı<input className="input mt-1" name="targetUrl" type="url" required placeholder="https://" /></label>
   <label className="text-sm font-semibold">Başlangıç<input className="input mt-1" name="startAt" type="datetime-local" /></label>
   <label className="text-sm font-semibold">Bitiş<input className="input mt-1" name="endAt" type="datetime-local" /></label>
   <label className="flex items-center gap-2 text-sm font-semibold md:col-span-2"><input type="checkbox" name="enabled" defaultChecked /> Kampanyayı etkinleştir</label>
   <button className="btn-primary md:col-span-2" disabled={busy}>{busy?"Dosya yükleniyor…":"Kampanyayı kaydet"}</button>
   {message&&<p role="status" className="text-sm font-semibold md:col-span-2">{message}</p>}
  </form>
   </div>
  </details>
  <div className="mt-5 space-y-2">{campaigns.map(c=><article key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
   <div className="flex min-w-0 items-center gap-3">
    {c.mediaType==="image"&&c.imageUrl?<img src={normalizeAdMediaUrl(c.imageUrl)} alt={c.title||"Reklam kampanyası"} className="h-16 w-24 rounded-lg border border-slate-200 object-contain"/>:c.mediaType==="video"?<div className="flex h-16 w-24 items-center justify-center rounded-lg bg-slate-900 text-2xl text-white">▶</div>:null}
    <div><p className="font-bold">{c.title || "Başlıksız kampanya"}</p><p className="text-xs text-slate-500">{c.slot} · {c.mediaType} · Öncelik {c.priority} · {c.enabled?"Etkin":"Pasif"}</p><p className="text-xs text-slate-400">{c.startAt?new Date(c.startAt).toLocaleString("tr-TR"):"Hemen"} – {c.endAt?new Date(c.endAt).toLocaleString("tr-TR"):"Süresiz"}</p></div>
   </div>
   <form action={deleteAdCampaign}><input type="hidden" name="id" value={c.id}/><button className="btn-danger">Sil</button></form>
  </article>)}{!campaigns.length&&<p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Henüz kampanya eklenmedi.</p>}</div>
 </section>;
}
