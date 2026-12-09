"use client";
import { useRef, useState } from "react";
import Link from "next/link";

type NavGroups = readonly { title: string; items: readonly (readonly [string,string,string])[] }[];

export default function AdminMobileNav({ groups }: { groups: NavGroups }) {
  const [open,setOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const scrollBy = (amount:number) => menuRef.current?.scrollBy({top:amount,behavior:"smooth"});
  return <div className="lg:hidden">
    {open && <button aria-label="Menüyü kapat" onClick={()=>setOpen(false)} className="fixed inset-0 z-[60] bg-slate-950/55 backdrop-blur-sm" />}
    <button onClick={()=>setOpen(v=>!v)} aria-expanded={open} className="fixed left-0 top-1/2 z-[80] -translate-y-1/2 rounded-r-2xl bg-[#10172a] px-3 py-5 text-xs font-black text-white shadow-xl ring-1 ring-white/20 [writing-mode:vertical-rl]">
      {open ? "MENÜYÜ KAPAT ×" : "☰ YÖNETİM"}
    </button>
    {open && <section className="fixed inset-y-3 left-3 z-[70] flex w-[min(340px,calc(100vw-3.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-[#10172a] shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-indigo-300">İFŞA ADMIN</p><h2 className="text-lg font-black text-white">Yönetim menüsü</h2></div><div className="flex gap-1"><button onClick={()=>scrollBy(-420)} aria-label="Yukarı kaydır" className="rounded-lg bg-white/10 px-3 py-2 text-white">↑</button><button onClick={()=>scrollBy(420)} aria-label="Aşağı kaydır" className="rounded-lg bg-white/10 px-3 py-2 text-white">↓</button><button onClick={()=>setOpen(false)} aria-label="Kapat" className="rounded-lg bg-white/10 px-3 py-2 text-white">✕</button></div></div>
      <nav ref={menuRef} className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-3 py-5">
        {groups.map(group=><section key={group.title}><p className="mb-2 px-3 text-[10px] font-extrabold tracking-[.18em] text-slate-500">{group.title}</p><div className="space-y-1">{group.items.map(([icon,label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-indigo-300">{icon}</span>{label}<span className="ml-auto text-slate-600">›</span></Link>)}</div></section>)}
      </nav>
      <Link href="/" target="_blank" className="m-3 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-bold text-white">Canlı siteyi aç ↗</Link>
    </section>}
  </div>;
}
