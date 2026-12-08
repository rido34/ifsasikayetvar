"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { categoryMatches, groupCategories } from "@/lib/categories";

export type PickerCat = { id: string; name: string; icon: string; slug?: string; groupName?: string | null };

/** Aranabilir, gruplu kategori seçici. Formlar ve e2e için gizli bir <select> bırakır. */
export default function CategoryPicker({
  categories, name, valueKey = "id", defaultValue = "", required, placeholder = "Kategori seçin veya arayın…",
}: {
  categories: PickerCat[];
  name: string;
  valueKey?: "id" | "slug";
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
}) {
  const val = (c: PickerCat) => (valueKey === "slug" ? c.slug || c.id : c.id);
  const initial = categories.find((c) => val(c) === defaultValue) || null;
  const [selected, setSelected] = useState<PickerCat | null>(initial);
  const [q, setQ] = useState(initial ? `${initial.icon} ${initial.name}` : "");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const browsingAll = !q.trim() || !!(selected && q.trim() === `${selected.icon} ${selected.name}`);
  const filtered = useMemo(() => {
    const src = browsingAll ? categories : categories.filter((c) => categoryMatches({ name: c.name, slug: c.slug, groupName: c.groupName }, q));
    return groupCategories(src.map((c) => ({ ...c, groupName: c.groupName || "Diğer" })));
  }, [categories, q, browsingAll]);

  function pick(c: PickerCat) {
    setSelected(c);
    setQ(`${c.icon} ${c.name}`);
    setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <select
        name={name}
        required={required}
        value={selected ? val(selected) : ""}
        onChange={(e) => {
          const c = categories.find((x) => val(x) === e.target.value) || null;
          setSelected(c);
          setQ(c ? `${c.icon} ${c.name}` : "");
        }}
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        data-testid="category-select"
      >
        <option value="" disabled>{placeholder}</option>
        {categories.map((c) => <option key={c.id} value={val(c)}>{c.icon} {c.name}</option>)}
      </select>
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); if (selected && e.target.value !== `${selected.icon} ${selected.name}`) setSelected(null); }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        className="input"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="category-picker-list"
        data-testid="category-search"
      />
      {open && (
        <div id="category-picker-list" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg" role="listbox">
          {filtered.length ? filtered.map(([group, list]) => (
            <div key={group}>
              <div className="sticky top-0 bg-slate-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{group}</div>
              {list.map((c) => (
                <button type="button" key={c.id} role="option" aria-selected={!!(selected && val(selected) === val(c))} onClick={() => pick(c)} className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-indigo-50 ${selected && val(selected) === val(c) ? "bg-indigo-50 font-semibold" : ""}`}>
                  <span className="text-lg">{c.icon}</span>
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          )) : <div className="px-3 py-4 text-sm text-slate-500">Eşleşen kategori yok. “Diğer”i deneyin.</div>}
        </div>
      )}
    </div>
  );
}
