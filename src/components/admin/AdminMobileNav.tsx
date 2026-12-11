"use client";
import { useState } from "react";
import Link from "next/link";

type NavGroups = readonly { title: string; items: readonly (readonly [string,string,string])[] }[];

export default function AdminMobileNav({ groups }: { groups: NavGroups }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("01 · KONTROL MERKEZİ");
  const close = () => setOpen(false);
  return <>
    {open && <button aria-label="Menüyü kapat" onClick={close} className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-sm" />}
    <div className="fixed left-0 top-1/2 z-[80] -translate-y-1/2 lg:left-5 lg:top-[104px] lg:translate-y-0">
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="ifsa-admin-menu" className="rounded-r-2xl bg-gradient-to-r from-[#17233c] to-[#263d68] px-3 py-4 text-xs font-black tracking-wider text-white shadow-xl ring-1 ring-white/20 transition hover:shadow-indigo-500/30 lg:rounded-2xl lg:px-5 lg:py-3">
        <span className="lg:hidden [writing-mode:vertical-rl]">{open ? "MENÜYÜ KAPAT ×" : "☰ YÖNETİM"}</span>
        <span className="hidden lg:inline">{open ? "✕ MENÜYÜ KAPAT" : "☰ YÖNETİM"}</span>
      </button>
    </div>
    {open && <section id="ifsa-admin-menu" className="fixed inset-y-3 left-3 z-[70] flex w-[min(350px,calc(100vw-3.5rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#10172a] shadow-2xl lg:inset-y-auto lg:left-5 lg:top-[154px] lg:max-h-[calc(100vh-175px)]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-indigo-300">İFŞA ADMIN</p><h2 className="text-lg font-black text-white">Yönetim menüsü</h2></div><button type="button" onClick={close} aria-label="Kapat" className="rounded-xl bg-white/10 px-3 py-2 text-white">✕</button></div>
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-4">
        {groups.map(group => <section key={group.title} className="overflow-hidden rounded-2xl border border-white/[.07]">
          <button type="button" onClick={() => setActive(v => v === group.title ? "" : group.title)} aria-expanded={active === group.title} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-extrabold tracking-wide text-white hover:bg-white/[.06]"><span>{group.title}</span><span className="text-indigo-300">{active === group.title ? "−" : "+"}</span></button>
          {active === group.title && <div className="space-y-1 border-t border-white/[.07] p-2">{group.items.map(([icon,label,href]) => <Link key={href} href={href} onClick={close} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-indigo-300">{icon}</span><span>{label}</span><span className="ml-auto text-slate-600">›</span></Link>)}</div>}
        </section>)}
      </nav>
      <Link href="/" onClick={close} className="m-3 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-indigo-500">Ana sayfaya git ↗</Link>
    </section>}
  </>;
}
