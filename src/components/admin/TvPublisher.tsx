"use client";

import { useState } from "react";

const CATEGORIES = [
  { value: "FILM", label: "Film" }, { value: "BELGESEL", label: "Belgesel" },
  { value: "PROGRAM", label: "Program" }, { value: "KISA_VIDEO", label: "Kısa Video" },
  { value: "HABER", label: "Haber Dosyası" },
];

export default function TvPublisher() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("PROGRAM");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setMessage("Önce video dosyasını seç."); return; }
    setBusy(true); setMessage("Video yükleniyor ve İFŞA TV'de yayımlanıyor…");
    try {
      const form = new FormData(); form.set("title", title); form.set("description", description); form.set("category", category); form.set("file", file);
      const response = await fetch("/api/admin/tv-yayinla", { method: "POST", body: form });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Yayın başarısız.");
      setMessage("Yayın başarıyla yayımlandı. İFŞA TV sayfasında görüntülenebilir.");
      setTitle(""); setDescription(""); setCategory("PROGRAM"); setFile(null); event.currentTarget.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Beklenmeyen hata."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div><label className="mb-1 block text-sm font-bold">Yayın başlığı</label><input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-3" /></div>
    <div><label className="mb-1 block text-sm font-bold">İçerik türü</label><select value={category} onChange={e=>setCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3">{CATEGORIES.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
    <div><label className="mb-1 block text-sm font-bold">Açıklama</label><textarea maxLength={3000} rows={4} value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-3" /></div>
    <div><label className="mb-1 block text-sm font-bold">Video (MP4 / MOV / WEBM · en fazla 50 MB)</label><input required type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" onChange={e=>setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /></div>
    <button disabled={busy} className="rounded-xl bg-rose-600 px-5 py-3 font-extrabold text-white disabled:opacity-50">{busy ? "Yayımlanıyor…" : "İFŞA TV'de yayımla"}</button>
    {message && <p role="status" aria-live="polite" className="text-sm font-semibold">{message}</p>}
  </form>;
}