"use client";

import { useRef, useState } from "react";

type UploadedPart = { partNumber: number; etag: string };
const ENDPOINT = "/api/admin/tv-yayinla/multipart";
const MAX_PARTS = 10_000;

export default function TvPublisher() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setMessage("Önce video dosyasını seç."); return; }
    if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) { setMessage("Yalnızca MP4, MOV veya WEBM yükleyebilirsin."); return; }
    setBusy(true); setProgress(0); setMessage("R2 üzerinde güvenli yükleme hazırlanıyor…");
    let key = "";
    let uploadId = "";
    let completed = false;
    try {
      const initResponse = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", title, description, size: file.size, mime: file.type }) });
      const init = await initResponse.json() as { key?: string; uploadId?: string; partSize?: number; partCount?: number; error?: string };
      if (!initResponse.ok || !init.key || !init.uploadId || !init.partSize || !init.partCount) throw new Error(init.error || "Yükleme başlatılamadı.");
      key = init.key; uploadId = init.uploadId;
      const parts: UploadedPart[] = [];
      let sent = 0;
      for (let partNumber = 1; partNumber <= init.partCount; partNumber++) {
        const start = (partNumber - 1) * init.partSize;
        const chunk = file.slice(start, Math.min(file.size, start + init.partSize));
        let uploaded: UploadedPart | null = null;
        let lastError = "Parça yüklenemedi.";
        for (let attempt = 1; attempt <= 3 && !uploaded; attempt++) {
          try {
            const response = await fetch(`${ENDPOINT}?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&partNumber=${partNumber}`, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: chunk });
            const data = await response.json() as UploadedPart & { error?: string };
            if (!response.ok || !data.etag) throw new Error(data.error || `Parça ${partNumber} yüklenemedi.`);
            uploaded = { partNumber, etag: data.etag };
          } catch (error) { lastError = error instanceof Error ? error.message : "Bağlantı hatası."; if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 1200)); }
        }
        if (!uploaded) throw new Error(lastError);
        parts.push(uploaded);
        sent += chunk.size;
        setProgress(Math.min(99, Math.round(sent / file.size * 100)));
        setMessage(`Video yükleniyor: ${(sent / 1024 / 1024).toFixed(1)} / ${(file.size / 1024 / 1024).toFixed(1)} MB`);
      }
      setMessage("Parçalar birleştiriliyor ve yayın kaydı oluşturuluyor…");
      const finishResponse = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "complete", key, uploadId, title, description, parts }) });
      const finish = await finishResponse.json() as { error?: string };
      if (!finishResponse.ok) throw new Error(finish.error || "Video tamamlanamadı.");
      completed = true;
      setProgress(100); setMessage("Video başarıyla yüklendi ve İFŞA TV'de yayımlandı.");
      setTitle(""); setDescription(""); setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Beklenmeyen yükleme hatası.");
      if (key && uploadId && !completed) {
        // Başarısız yükleme otomatik iptal edilir; aynı dosyayı yeniden seçerek tekrar başlanabilir.
        await fetch(`${ENDPOINT}?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}`, { method: "DELETE" }).catch(() => {});
      }
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div><label className="mb-1 block text-sm font-bold">Yayın başlığı</label><input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-3" /></div>
    <div><label className="mb-1 block text-sm font-bold">Açıklama</label><textarea maxLength={3000} rows={4} value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-3" /></div>
    <div className="space-y-2"><label className="mb-1 block text-sm font-bold">Video dosyası (MP4 / MOV / WEBM)</label><input ref={inputRef} required type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" onChange={e=>setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /><p className="text-xs text-slate-500">50 MB sınırı kaldırıldı. Dosya, büyük boyutlarda otomatik parçalara ayrılarak doğrudan R2'ye yüklenir. R2'nin kendi nesne ve parça sınırları geçerlidir.</p>{file && <p className="text-xs font-semibold text-slate-700">Seçilen dosya: {file.name} · {(file.size / 1024 / 1024 / 1024).toFixed(2)} GB</p>}</div>
    {busy && <div className="space-y-2"><div className="flex justify-between text-xs font-bold"><span>Yükleme ilerlemesi</span><span>{progress}%</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-rose-600 transition-all" style={{ width: `${progress}%` }} /></div></div>}
    <button disabled={busy || !file} className="rounded-xl bg-rose-600 px-5 py-3 font-extrabold text-white disabled:opacity-50">{busy ? "Yükleniyor…" : "İFŞA TV'ye yükle ve yayımla"}</button>
    {message && <p role="status" aria-live="polite" className="text-sm font-semibold">{message}</p>}
  </form>;
}
