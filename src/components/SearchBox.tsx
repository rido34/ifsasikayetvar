"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

type Result = { companies: { name: string; slug: string; n: number }[]; complaints: { id: string; title: string; company: string }[] };
type Opt = { key: string; href: string; label: string; sub: string; kind: "firma" | "sikayet" };

/** Firma + şikayet otomatik tamamlamalı arama kutusu. Boş geçilirse/JS yoksa normal /sikayetler?q= aramasına düşer. */
export default function SearchBox({
  formClassName = "", inputClassName = "input", placeholder = "Firma veya şikayet ara…", placeholders, leading, children, onNavigate,
}: { formClassName?: string; inputClassName?: string; placeholder?: string; placeholders?: string[]; leading?: ReactNode; children?: ReactNode; onNavigate?: () => void }) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // Dönen örnek ifadeler (daktilo): yalnızca kutu boşken ve odakta değilken; "hareketi azalt" açıksa sabit kalır. Bunlar ÖRNEK arama ifadeleridir, şikayet değildir.
  useEffect(() => {
    if (!placeholders?.length || q || focused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTyped(null); return; }
    let i = 0, n = 0, dir = 1, t: ReturnType<typeof setTimeout>;
    const step = () => {
      const w = placeholders[i % placeholders.length];
      n += dir;
      setTyped(w.slice(0, n));
      let wait = dir > 0 ? 70 : 35;
      if (dir > 0 && n >= w.length) { dir = -1; wait = 1500; }
      else if (dir < 0 && n <= 0) { dir = 1; i++; wait = 350; }
      t = setTimeout(step, wait);
    };
    t = setTimeout(step, 900);
    return () => clearTimeout(t);
  }, [placeholders, q, focused]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes(null); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/arama?q=${encodeURIComponent(term)}`, { signal: ctl.signal });
        if (r.ok) { setRes(await r.json()); setActive(-1); }
      } catch { /* iptal / ağ hatası: öneri gösterilmez */ }
    }, 220);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  const opts: Opt[] = res
    ? [
        ...res.companies.map((c): Opt => ({ key: "f" + c.slug, href: `/firma/${c.slug}`, label: c.name, sub: `${c.n} şikayet`, kind: "firma" })),
        ...res.complaints.map((c): Opt => ({ key: "s" + c.id, href: `/sikayet/${c.id}`, label: c.title, sub: c.company, kind: "sikayet" })),
      ]
    : [];
  const go = (href: string) => { setOpen(false); onNavigate?.(); router.push(href); };
  const listId = `${id}-list`;
  const showList = open && q.trim().length >= 2 && res !== null;

  return (
    <div ref={box} className="relative" role="search">
      <form
        action="/sikayetler"
        className={formClassName}
        onSubmit={(e) => {
          if (active >= 0 && opts[active]) { e.preventDefault(); go(opts[active].href); }
          else if (!q.trim()) e.preventDefault();
          else onNavigate?.();
        }}
      >
        {leading}
        <input
          name="q" value={q} autoComplete="off" placeholder={typed !== null ? (typed || " ") + "▍" : placeholder} aria-label="Ara" className={inputClassName}
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); setFocused(true); }}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && opts.length) { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % opts.length); }
            else if (e.key === "ArrowUp" && opts.length) { e.preventDefault(); setActive((a) => (a <= 0 ? opts.length - 1 : a - 1)); }
            else if (e.key === "Escape") { setOpen(false); setActive(-1); }
          }}
        />
        {children}
      </form>
      {showList && (
        <div id={listId} role="listbox" data-testid="search-suggest" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] min-w-[18rem] overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-left text-slate-900 shadow-xl">
          {opts.length === 0 ? (
            <div className="px-3 py-3 text-sm text-slate-500">
              Sonuç yok. <button type="button" className="font-semibold text-brand-700" onClick={() => go("/sikayet-yaz")}>Şikayet yaz →</button>
            </div>
          ) : (
            (["firma", "sikayet"] as const).map((kind) => {
              const group = opts.filter((o) => o.kind === kind);
              if (!group.length) return null;
              return (
                <div key={kind}>
                  <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{kind === "firma" ? "Firmalar" : "Şikayetler"}</div>
                  {group.map((o) => {
                    const i = opts.indexOf(o);
                    return (
                      <a
                        key={o.key} id={`${id}-o${i}`} role="option" aria-selected={i === active} href={o.href}
                        onClick={(e) => { e.preventDefault(); go(o.href); }}
                        onMouseEnter={() => setActive(i)}
                        className={`block rounded-xl px-3 py-2 ${i === active ? "bg-brand-50" : "hover:bg-slate-50"}`}
                      >
                        <span className="block truncate text-sm font-semibold">{o.label}</span>
                        <span className="block truncate text-xs text-slate-500">{o.sub}</span>
                      </a>
                    );
                  })}
                </div>
              );
            })
          )}
          <a href={`/sikayetler?q=${encodeURIComponent(q.trim())}`} onClick={(e) => { e.preventDefault(); go(`/sikayetler?q=${encodeURIComponent(q.trim())}`); }} className="mt-1 block rounded-xl border-t border-slate-100 px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-slate-50">
            “{q.trim()}” için tüm sonuçlar →
          </a>
        </div>
      )}
    </div>
  );
}
