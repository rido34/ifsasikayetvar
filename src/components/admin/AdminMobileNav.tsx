"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const groups = [
  { title: "Genel bakış", items: [
    ["▦","Kontrol kokpiti","/admin/ozet"],["◷","Günlük rapor","/admin?sekme=rapor"]
  ]},
  { title: "Moderasyon", items: [
    ["◉","Onay bekleyen","/admin?sekme=bekleyen"],["⚑","Bildirimler","/admin?sekme=bildirimler"],["⊖","Kaldırma talepleri","/admin?sekme=kaldirma"],["⚠","Dikkat listesi","/admin?sekme=dikkat"],["☷","Tüm şikâyetler","/admin?sekme=tumu"],["≡","İşlem kayıtları","/admin?sekme=kayitlar"]
  ]},
  { title: "Firma yönetimi", items: [
    ["▣","Firma yönetimi","/admin/firmalar"],["₺","Firma cüzdanları","/admin/cuzdan"],["◇","Firma başvuruları","/admin?sekme=sahiplenme"],["✧","Firma paketleri","/admin?sekme=firmapremium"],["✓","Mavi tik","/admin?sekme=mavitik"],["♡","Öncelikli destek","/admin?sekme=destek"]
  ]},
  { title: "İletişim ve yayın", items: [
    ["✉","İletişim mesajları","/admin?sekme=iletisim"],["↗","Firma e-postaları","/admin?sekme=firmaeposta"],["▤","Toplu duyuru","/admin?sekme=duyuru"],["▣","Reklam yönetimi","/admin/reklam"],["▥","Reklam istatistikleri","/admin/reklam/istatistik"],["✉","Reklam başvuruları","/admin/reklam/basvurular"],["▣","Firma reklam talepleri","/admin/reklam/firma-basvurulari"],["▶","İFŞA TV önizleme","/tv"],["◉","Otomatik gündem","/gundem"]
  ]}
] as const;

export default function AdminMobileNav() {
  const [open,setOpen] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);
  const scroll = (direction: "up" | "down") => scrollRef.current?.scrollBy({ top: direction === "up" ? -320 : 320, behavior: "smooth" });
  return <div className="lg:hidden">
    {open && <button aria-label="Menüyü kapat" onClick={()=>setOpen(false)} className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px]" />}
    {open && <section className="fixed bottom-4 left-3 top-4 z-[70] flex w-[min(82vw,340px)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">İFŞA yönetim</p><h2 className="text-lg font-black">Yönetim menüsü</h2></div><button onClick={()=>setOpen(false)} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold">Kapat ✕</button></div>
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
        <span className="text-xs text-slate-500">Menüde yukarı / aşağı ilerle</span>
        <div className="flex gap-2"><button aria-label="Menüyü yukarı kaydır" onClick={()=>scroll("up")} className="rounded-lg border px-3 py-1.5 font-bold">↑</button><button aria-label="Menüyü aşağı kaydır" onClick={()=>scroll("down")} className="rounded-lg border px-3 py-1.5 font-bold">↓</button></div>
      </div>
      <section ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {groups.map(g=><div key={g.title} className="mb-5"><h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">{g.title}</h3><div className="grid gap-2">{g.items.map(([icon,label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 active:bg-indigo-50"><span className="w-6 text-center text-lg text-indigo-600">{icon}</span><span>{label}</span><span className="ml-auto text-slate-300">›</span></Link>)}</div></div>)}
        <Link href="/" target="_blank" className="flex items-center justify-center rounded-xl bg-slate-100 p-3 text-sm font-bold text-slate-700">Siteyi görüntüle ↗</Link>
      </section>
    </section>}
    <button onClick={()=>setOpen(v=>!v)} aria-expanded={open} className="fixed left-0 top-1/2 z-[80] flex -translate-y-1/2 items-center gap-1 rounded-r-2xl bg-slate-950 px-2.5 py-4 text-xs font-extrabold text-white shadow-xl ring-1 ring-white/20"><span className="text-lg">☷</span><span className="[writing-mode:vertical-rl]">{open?"Kapat":"Yönetim"}</span></button>
  </div>;
}
