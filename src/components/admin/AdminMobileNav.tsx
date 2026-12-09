"use client";

import { useState } from "react";
import Link from "next/link";

const groups = [
  { title: "Genel bakış", items: [
    ["▦","Kontrol kokpiti","/admin/ozet"],["◷","Günlük rapor","/admin?sekme=rapor"]
  ]},
  { title: "Moderasyon", items: [
    ["◉","Onay bekleyen","/admin?sekme=bekleyen"],["⚑","Bildirimler","/admin?sekme=bildirimler"],["⊖","Kaldırma talepleri","/admin?sekme=kaldirma"],["⚠","Dikkat listesi","/admin?sekme=dikkat"],["☷","Tüm şikâyetler","/admin?sekme=tumu"],["≡","İşlem kayıtları","/admin?sekme=kayitlar"]
  ]},
  { title: "Firma yönetimi", items: [["▣","Firma yönetimi","/admin/firmalar"],["₺","Firma cüzdanları","/admin/cuzdan"],["◇","Firma başvuruları","/admin?sekme=sahiplenme"],["✧","Firma paketleri","/admin?sekme=firmapremium"],["✓","Mavi tik","/admin?sekme=mavitik"],["♡","Öncelikli destek","/admin?sekme=destek"]
  ]},
  { title: "İletişim ve yayın", items: [
    ["✉","İletişim mesajları","/admin?sekme=iletisim"],["↗","Firma e-postaları","/admin?sekme=firmaeposta"],["▤","Toplu duyuru","/admin?sekme=duyuru"],["▣","Reklam yönetimi","/admin/reklam"],["▥","Reklam istatistikleri","/admin/reklam/istatistik"],["✉","Reklam başvuruları","/admin/reklam/basvurular"],["▣","Firma reklam talepleri","/admin/reklam/firma-basvurulari"],["▶","İFŞA TV önizleme","/tv"],["◉","Otomatik gündem","/gundem"]
  ]}
] as const;

export default function AdminMobileNav() {
  const [open,setOpen] = useState(false);
  return <div className="lg:hidden">
    {open && <button aria-label="Menüyü kapat" onClick={()=>setOpen(false)} className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px]" />}
    {open && <section className="fixed bottom-[5.25rem] left-3 right-3 z-[70] max-h-[72dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">İFŞA yönetim</p><h2 className="text-lg font-black">Hızlı menü</h2></div><button onClick={()=>setOpen(false)} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold">Kapat ✕</button></div>
      {groups.map(g=><div key={g.title} className="mb-4"><h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">{g.title}</h3><div className="grid grid-cols-2 gap-2">{g.items.map(([icon,label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50"><span className="text-lg text-indigo-600">{icon}</span><span>{label}</span></Link>)}</div></div>)}
      <Link href="/" target="_blank" className="mt-1 flex items-center justify-center rounded-xl bg-slate-100 p-3 text-sm font-bold text-slate-700">Siteyi görüntüle ↗</Link>
    </section>}
    <button onClick={()=>setOpen(v=>!v)} aria-expanded={open} className="fixed bottom-4 left-4 z-[80] flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_8px_30px_rgba(15,23,42,.35)] ring-1 ring-white/20"><span className="text-lg">☷</span>{open?"Menüyü kapat":"Yönetim menüsü"}</button>
  </div>;
}
