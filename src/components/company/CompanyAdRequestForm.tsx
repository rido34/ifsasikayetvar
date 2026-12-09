"use client";
import { useState } from "react";
const platforms=[["WEBSITE","Web sitesi"],["INSTAGRAM","Instagram"],["FACEBOOK","Facebook"],["TIKTOK","TikTok"],["YOUTUBE","YouTube"]];
export default function CompanyAdRequestForm(){
 const [file,setFile]=useState<File|null>(null); const [preview,setPreview]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
 function choose(f:File|null){setFile(f);setPreview(f?URL.createObjectURL(f):"");}
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!file){setMessage("Önce görsel veya video yükleyin.");return;}setBusy(true);setMessage("");try{const r=await fetch("/api/firma-reklam",{method:"POST",body:new FormData(e.currentTarget)});const j=await r.json();if(!r.ok)throw new Error(j.error||"Başvuru gönderilemedi.");setMessage("Başvurunuz yönetici onayına gönderildi.");e.currentTarget.reset();choose(null);}catch(err){setMessage(err instanceof Error?err.message:"Bağlantı hatası.");}finally{setBusy(false);}}
 return <section className="card mt-6 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Reklam merkezi</p><h2 className="mt-1 text-xl font-black">Yeni reklam başvurusu</h2><p className="mt-1 text-sm text-slate-500">İçeriğinizi yükleyin, önizleyin ve onaya gönderin.</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Yönetici onayı gerekir</span></div>
 <form onSubmit={submit} className="mt-4 grid gap-3 md:grid-cols-2">
 <label className="text-sm font-semibold">Yayın platformu<select name="platform" className="input mt-1" required>{platforms.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
 <label className="text-sm font-semibold">Reklam alanı / yerleşim<input name="placement" className="input mt-1" required maxLength={80} placeholder="Örn. Ana sayfa üst banner"/></label>
 <label className="text-sm font-semibold md:col-span-2">Reklam başlığı<input name="title" className="input mt-1" required maxLength={100}/></label>
 <label className="text-sm font-semibold md:col-span-2">Reklam açıklaması<textarea name="bodyText" className="input mt-1 min-h-24" required maxLength={500}/></label>
 <label className="text-sm font-semibold md:col-span-2">Hedef bağlantı<input name="targetUrl" type="url" className="input mt-1" required placeholder="https://..."/></label>
 <label className="text-sm font-semibold md:col-span-2">Görsel veya video (en fazla 20 MB)<input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" className="input mt-1" required onChange={e=>choose(e.target.files?.[0]||null)}/></label>
 {preview&&<div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="mb-2 text-xs font-bold text-slate-500">ÖNİZLEME</p>{file?.type.startsWith("video/")?<video src={preview} controls className="max-h-80 w-full rounded-lg"/>:<img src={preview} alt="Reklam önizlemesi" className="max-h-80 w-full rounded-lg object-contain"/>}<p className="mt-2 text-sm font-bold">{(document.querySelector('input[name="title"]') as HTMLInputElement|null)?.value||"Reklam başlığı"}</p></div>}
 <p className="text-xs text-slate-500 md:col-span-2">Web sitesi reklamları onaydan sonra seçilen alanda yayınlanabilir. Sosyal medya platformlarında yayın için ilgili hesap ve reklam API bağlantısı ayrıca gerekir.</p>
 <button disabled={busy} className="btn-primary md:col-span-2">{busy?"Gönderiliyor…":"Reklam başvurusunu gönder"}</button><p role="status" className="text-sm md:col-span-2">{message}</p>
 </form></section>;
}
