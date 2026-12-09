"use client";

import { saveAdCampaign, deleteAdCampaign } from "@/app/actions/ads";

type Campaign = { id:string; slot:string; title:string; mediaType:string; priority:number; startAt:string|null; endAt:string|null; enabled:boolean };

const slots = [
  ["global-top","Tüm sayfalar · Üst"],["global-bottom","Tüm sayfalar · Alt"],["global-left","Sol dikey"],["global-right","Sağ dikey"],
  ["home-top","Ana sayfa · Üst"],["home-middle","Ana sayfa · Orta"],["home-bottom","Ana sayfa · Alt"],["home-footer","Ana sayfa · Footer"],
  ["packages-top","Paketler · Üst"],["packages-bottom","Paketler · Alt"],["contact-top","İletişim · Üst"],["contact-bottom","İletişim · Alt"],
  ["help-top","Yardım · Üst"],["help-bottom","Yardım · Alt"],["legal-top","Yasal · Üst"],["legal-bottom","Yasal · Alt"],
];

export default function AdCampaignManager({ campaigns }: { campaigns:Campaign[] }) {
 return <section className="card mt-8 p-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">VIP kampanyalar</p><h2 className="mt-1 text-xl font-black">Reklam rotasyonu ve zamanlama</h2><p className="mt-1 text-sm text-slate-500">Aynı alandaki aktif kampanyalar önceliğe göre sıralanır; eşit öncelikliler dakika bazında sırayla gösterilir.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{campaigns.length} kampanya</span></div>
  <form action={saveAdCampaign} className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
   <label className="text-sm font-semibold">Yayın alanı<select className="input mt-1" name="slot">{slots.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className="text-sm font-semibold">Reklam türü<select className="input mt-1" name="mediaType"><option value="image">Görsel</option><option value="video">Video</option><option value="text">Metin</option></select></label>
   <label className="text-sm font-semibold">Başlık<input className="input mt-1" name="title" maxLength={80} /></label>
   <label className="text-sm font-semibold">Öncelik (1–100)<input className="input mt-1" name="priority" type="number" min="1" max="100" defaultValue="50" /></label>
   <label className="text-sm font-semibold md:col-span-2">Açıklama<input className="input mt-1" name="bodyText" maxLength={240} /></label>
   <label className="text-sm font-semibold md:col-span-2">Görsel URL<input className="input mt-1" name="imageUrl" type="url" placeholder="https://" /></label>
   <label className="text-sm font-semibold md:col-span-2">Video URL<input className="input mt-1" name="videoUrl" type="url" placeholder="https://" /></label>
   <label className="text-sm font-semibold md:col-span-2">Hedef bağlantı<input className="input mt-1" name="targetUrl" type="url" required placeholder="https://" /></label>
   <label className="text-sm font-semibold">Başlangıç<input className="input mt-1" name="startAt" type="datetime-local" /></label>
   <label className="text-sm font-semibold">Bitiş<input className="input mt-1" name="endAt" type="datetime-local" /></label>
   <label className="flex items-center gap-2 text-sm font-semibold md:col-span-2"><input type="checkbox" name="enabled" defaultChecked /> Kampanyayı etkinleştir</label>
   <button className="btn-primary md:col-span-2">Kampanyayı kaydet</button>
  </form>
  <div className="mt-5 space-y-2">{campaigns.map(c=><article key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
   <div><p className="font-bold">{c.title || "Başlıksız kampanya"}</p><p className="text-xs text-slate-500">{c.slot} · {c.mediaType} · Öncelik {c.priority} · {c.enabled?"Etkin":"Pasif"}</p><p className="text-xs text-slate-400">{c.startAt?new Date(c.startAt).toLocaleString("tr-TR"):"Hemen"} – {c.endAt?new Date(c.endAt).toLocaleString("tr-TR"):"Süresiz"}</p></div>
   <form action={deleteAdCampaign}><input type="hidden" name="id" value={c.id}/><button className="btn-danger">Sil</button></form>
  </article>)}{!campaigns.length&&<p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Henüz kampanya eklenmedi.</p>}</div>
 </section>;
}
