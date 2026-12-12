"use client";

import { useMemo, useState } from "react";
import type { Film } from "@/lib/film-catalog";

export default function FilmCatalogManager({ initialFilms }: { initialFilms: Film[] }) {
  const [films, setFilms] = useState(initialFilms);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(initialFilms));
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const hasUnsavedChanges = JSON.stringify(films) !== savedSnapshot;
  const filtered = useMemo(() => films.filter((film) => `${film.title} ${film.genre}`.toLocaleLowerCase("tr").includes(query.toLocaleLowerCase("tr"))), [films, query]);
  const current = films.find((film) => film.id === editing);
  function patch(id: string, values: Partial<Film>) { setFilms((list) => list.map((film) => film.id === id ? { ...film, ...values } : film)); }
  function bulk(action: "active" | "inactive" | "feature" | "unfeature") {
    if (!selected.length) return;
    setFilms((list) => list.map((film) => selected.includes(film.id) ? {
      ...film,
      active: action === "active" ? true : action === "inactive" ? false : film.active,
      featured: action === "feature" ? film.id === selected[0] : action === "unfeature" ? false : film.featured,
    } : action === "feature" ? { ...film, featured: false } : film));
    setMessageTone("info");
    setMessage(`${selected.length} film için değişiklik hazırlandı. Kalıcı olması için Kaydet'e bas.`);
  }
  function moveFilm(id: string, direction: -1 | 1) {
    setFilms((list) => { const from = list.findIndex((film) => film.id === id); const to = from + direction; if (from < 0 || to < 0 || to >= list.length) return list; const next = [...list]; [next[from], next[to]] = [next[to], next[from]]; return next; });
  }
  async function save(list?: Film[]) {
    const filmsToSave = list ?? films;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/tv-films", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ films: filmsToSave }) });
      const data = await response.json() as { error?: string; count?: number };
      if (!response.ok) throw new Error(data.error || `Kaydetme başarısız (HTTP ${response.status}).`);
      setSavedSnapshot(JSON.stringify(filmsToSave));
      setSelected([]);
      setMessageTone("success");
      setMessage("Kaydedildi");
      setTimeout(() => setMessage(""), 10_000);
      return true;
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "Beklenmeyen hata.");
      setTimeout(() => setMessage(""), 10_000);
      return false;
    } finally { setBusy(false); }
  }
  async function uploadPoster(file?: File) {
    if (!file || !current) return;
    setMessage("");
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) { setMessageTone("error"); setMessage("Afiş dosyası en fazla 5 MB olabilir."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setMessageTone("error"); setMessage("Afiş JPG, PNG veya WEBP olmalı."); return; }
    setUploadingPoster(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("filmId", current.id);
      const response = await fetch("/api/admin/film-poster", { method: "POST", body: form });
      const data = await response.json() as { url?: string; saved?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error || "Afiş yüklenemedi.");
      if (!data.url || !data.url.startsWith("/api/film-poster/") || data.url.startsWith("//") || data.url.startsWith("blob:") || data.url.startsWith("data:")) {
        throw new Error("Sunucu kalıcı afiş adresi döndürmedi.");
      }

      const nextFilms = films.map((film) => film.id === current.id ? { ...film, posterUrl: data.url! } : film);
      setFilms(nextFilms);
      if (data.saved) {
        setSavedSnapshot((snapshot) => {
          try {
            const baseline = JSON.parse(snapshot) as Film[];
            return JSON.stringify(baseline.map((film) => film.id === current.id ? { ...film, posterUrl: data.url! } : film));
          } catch {
            return JSON.stringify(nextFilms);
          }
        });
        setMessageTone("success");
        setMessage("Afiş yüklendi ve kaydedildi.");
      } else {
        setMessageTone("error");
        setMessage(`Afiş yüklendi ama kayıt başarısız: ${data.error || "Bilinmeyen kayıt hatası."}`);
      }
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "Afiş yüklenirken beklenmeyen hata.");
    } finally {
      setUploadingPoster(false);
    }
  }
  return <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <header className="bg-slate-950 p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-black tracking-[.25em] text-amber-300">🍿 FİLM KATALOĞU</p><h2 className="mt-1 text-2xl font-black">Film Yönetim Merkezi</h2><p className="mt-1 text-xs text-slate-300">Afiş, başlık, açıklama, görünürlük ve sıralamayı yönet. Ana sayfa en yeni sıradaki 5 aktif filmi gösterir.</p></div><button type="button" disabled={busy || uploadingPoster} onClick={()=>void save()} className="rounded-xl bg-amber-300 px-5 py-3 text-sm font-black text-slate-950 disabled:opacity-50">{busy ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</button></div>
      <div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-white/10 p-3"><p className="text-[9px] text-slate-300">TOPLAM</p><p className="text-2xl font-black">{films.length}</p></div><div className="rounded-xl bg-white/10 p-3"><p className="text-[9px] text-slate-300">YAYINDA</p><p className="text-2xl font-black">{films.filter(f=>f.active!==false).length}</p></div><div className="rounded-xl bg-white/10 p-3"><p className="text-[9px] text-slate-300">SEÇİLEN</p><p className="text-2xl font-black">{selected.length}</p></div></div>
    </header>
    <div className="space-y-4 p-4 pb-24 sm:p-5">
      <div className="flex flex-wrap gap-2"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Film adı veya tür ara…" className="min-w-[180px] flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm" /><button type="button" onClick={()=>setSelected(filtered.map(f=>f.id))} className="rounded-xl border px-3 py-2 text-xs font-bold">Görünenleri seç</button><button type="button" onClick={()=>setSelected([])} className="rounded-xl border px-3 py-2 text-xs font-bold">Seçimi temizle</button></div>
      <div className="flex flex-wrap gap-2 rounded-xl bg-slate-50 p-3"><span className="self-center text-xs font-black text-slate-600">Toplu işlem:</span><button type="button" onClick={()=>bulk("active")} className="rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800">Yayına al</button><button type="button" onClick={()=>bulk("inactive")} className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-bold">Yayından kaldır</button><button type="button" onClick={()=>bulk("feature")} className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">İlk seçileni öne çıkar</button><button type="button" onClick={()=>bulk("unfeature")} className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-bold">Öne çıkarmayı kaldır</button></div>
      <div className="divide-y divide-slate-100">{filtered.map(film=><article key={film.id} className="flex flex-wrap items-center gap-3 py-4">
        <input aria-label={film.title+" seç"} type="checkbox" checked={selected.includes(film.id)} onChange={e=>setSelected(list=>e.target.checked?[...list,film.id]:list.filter(id=>id!==film.id))} className="h-4 w-4"/>
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 to-amber-800">{film.posterUrl ? <img src={film.posterUrl} alt={film.title + " afişi"} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-2xl">🎬</span>}</div>
        <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-black">{film.title}</h3><p className="text-xs text-slate-500">{film.year} · {film.genre} · {film.duration}</p><div className="mt-1 flex gap-2 text-[10px] font-bold">{film.active===false?<span className="text-slate-500">GİZLİ</span>:<span className="text-emerald-700">YAYINDA</span>}{film.featured&&<span className="text-amber-700">★ ÖNE ÇIKAN</span>}</div></div>
        <div className="flex gap-1"><button type="button" aria-label="Yukarı taşı" onClick={()=>moveFilm(film.id,-1)} className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-bold">↑</button><button type="button" aria-label="Aşağı taşı" onClick={()=>moveFilm(film.id,1)} className="rounded-lg border border-slate-300 px-2 py-2 text-xs font-bold">↓</button><button type="button" onClick={()=>setEditing(film.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Düzenle</button></div>
      </article>)}</div>
      {current && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-5"><div role="dialog" aria-modal="true" aria-label="Film düzenle" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"><div className="flex items-center justify-between"><h3 className="text-xl font-black">Filmi düzenle</h3><button type="button" onClick={()=>setEditing(null)} className="rounded-lg border px-3 py-2 text-sm">Kapat</button></div><div className="mt-4 grid gap-3 sm:grid-cols-2">
        {([["title","Film adı"],["year","Yıl"],["genre","Tür"],["duration","Süre"],["tagline","Kısa slogan"],["source","Yapım kaynağı URL"],["license","Lisans"],["licenseUrl","Lisans URL"]] as const).map(([key,label])=><label key={key} className="space-y-1 text-xs font-bold text-slate-700">{label}<input value={String(current[key]??"")} onChange={e=>patch(current.id,{[key]:e.target.value})} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>)}
        <div className="space-y-2 sm:col-span-2"><label className="block space-y-1 text-xs font-bold text-slate-700">Film afişi (JPG, PNG veya WEBP · en fazla 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingPoster} onChange={e=>{const file=e.target.files?.[0]; void uploadPoster(file); e.currentTarget.value="";}} className="block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>{uploadingPoster&&<p className="text-xs font-semibold text-amber-700">Afiş R2'ye yükleniyor…</p>}{current.posterUrl&&<p className="break-all text-[11px] text-slate-500">Kalıcı afiş adresi: {current.posterUrl}</p>}</div>
        <label className="space-y-1 text-xs font-bold text-slate-700 sm:col-span-2">Film konusu / açıklama<textarea rows={4} value={current.synopsis} onChange={e=>patch(current.id,{synopsis:e.target.value})} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="space-y-1 text-xs font-bold text-slate-700 sm:col-span-2">Telif ve kaynak atfı<textarea rows={2} value={current.credit} onChange={e=>patch(current.id,{credit:e.target.value})} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={current.active!==false} onChange={e=>patch(current.id,{active:e.target.checked})}/> Katalogda yayınla</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!current.featured} onChange={e=>{if(e.target.checked){setFilms(list=>list.map(f=>({...f,featured:f.id===current.id})));}else{patch(current.id,{featured:false});}}}/> Öne çıkan film</label>
      </div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setEditing(null)} className="rounded-xl border px-4 py-3 text-sm font-bold">Kapat</button><button type="button" onClick={()=>{setEditing(null);setMessageTone("info");setMessage("Film düzenlendi. Kalıcı olması için Değişiklikleri kaydet'e bas.");}} className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-black text-white">Düzenlemeyi tamamla</button></div></div></div>}
      {message&&<p role="status" aria-live="polite" className={`rounded-xl p-3 text-sm font-semibold ${messageTone==="error"?"bg-red-50 text-red-800":messageTone==="success"?"bg-emerald-50 text-emerald-800":"bg-blue-50 text-blue-900"}`}>{message}</p>}
    </div>
    {hasUnsavedChanges&&<div className="fixed inset-x-0 bottom-0 z-[60] border-t border-amber-300 bg-amber-50 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,.12)]"><div className="mx-auto flex max-w-5xl items-center justify-between gap-3"><p className="text-sm font-bold text-amber-950">Kaydedilmemiş değişiklikler var</p><button type="button" disabled={busy||uploadingPoster} onClick={()=>void save()} className="shrink-0 rounded-xl bg-slate-950 px-5 py-3 text-sm font-black text-white disabled:opacity-50">{busy?"Kaydediliyor…":"Kaydet"}</button></div></div>}
  </section>;
}
