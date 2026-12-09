"use client";

import { useState } from "react";
import { saveAdSlot } from "@/app/actions/ads";

type Slot={id:string;title:string;note:string;data:{title?:string;imageUrl?:string;targetUrl?:string;enabled?:boolean}};
export default function AdminAdsForm({slots}:{slots:Slot[]}) {
 const [busy,setBusy]=useState<string|null>(null);
 const [message,setMessage]=useState("");
 async function upload(file:File,slot:string,form:HTMLFormElement) {
   if(!file)return;
   if(file.size>5*1024*1024){setMessage("Görsel en fazla 5 MB olabilir.");return;}
   setBusy(slot);setMessage("");
   try {
    const body=new FormData();body.set("file",file);
    const response=await fetch("/api/admin/reklam-yukle",{method:"POST",body});
    const result=await response.json() as {error?:string;url?:string};
    if(!response.ok||!result.url)throw new Error(result.error||"Görsel yüklenemedi.");
    const field=form.elements.namedItem("imageUrl") as HTMLInputElement;
    field.value=result.url;
    const preview=form.querySelector("img[data-ad-preview]") as HTMLImageElement|null;
    if(preview){preview.src=result.url;preview.classList.remove("hidden");}
    setMessage("Görsel yüklendi. Ön izlemeyi kontrol edip Kaydet'e basın.");
   } catch(e){setMessage(e instanceof Error?e.message:"Yükleme başarısız.");}
   finally{setBusy(null);}
 }
 return <div className="mt-6 grid gap-5 xl:grid-cols-2">
 {slots.map(slot=><form key={slot.id} action={saveAdSlot} className="card space-y-4 p-4 sm:p-5">
  <input type="hidden" name="slot" value={slot.id}/>
  <div><div className="flex items-center justify-between gap-2"><h2 className="font-extrabold">{slot.title}</h2><span className={slot.data.enabled?"rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700":"rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500"}>{slot.data.enabled?"Yayında":"Pasif"}</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{slot.note}</p></div>
  <label className="block text-sm font-semibold">Reklam başlığı<input className="input mt-1" name="title" maxLength={80} defaultValue={slot.data.title||""} placeholder="Örn. Sponsorlu içerik"/></label>
  <div className="space-y-2"><label className="block text-sm font-semibold">Reklam görseli yükle <span className="font-normal text-slate-400">(JPG, PNG, WEBP · 5 MB)</span></label><input className="block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy===slot.id} onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void upload(f,slot.id,e.currentTarget.form!);}}/><img data-ad-preview src={slot.data.imageUrl||""} alt="Reklam ön izlemesi" className={`max-h-64 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain p-2 ${slot.data.imageUrl?"":"hidden"}`}/><input className="input" name="imageUrl" type="url" defaultValue={slot.data.imageUrl||""} placeholder="Görsel yükleyince otomatik dolar"/></div>
  <label className="block text-sm font-semibold">Tıklanınca açılacak adres<input className="input mt-1" name="targetUrl" type="url" defaultValue={slot.data.targetUrl||""} placeholder="https://reklamverenin-sitesi.com"/></label>
  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="enabled" defaultChecked={!!slot.data.enabled}/> Bu reklamı yayınla</label>
  <button className="btn-primary w-full" disabled={busy===slot.id}>{busy===slot.id?"Görsel yükleniyor…":"Reklamı kaydet ve yayınla"}</button>
 </form>)}
 {message&&<p role="status" className="xl:col-span-2 rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-800">{message}</p>}
 </div>;
}
