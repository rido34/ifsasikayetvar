"use client";
import { useEffect, useState } from "react";

type Item = { key: string; file: File; kind: "PHOTO" | "VIDEO"; progress: number; id?: string; name?: string; error?: string; preview?: string };

const MB = 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_EXT = /\.(mp4|mov|webm|m4v)$/i;

/** Fotoğraf (en fazla 5, doğrulanmış üyeler 10; her biri 5 MB) ve video (en fazla 1, 50 MB) seçer; her dosyayı ayrı istekle /api/uploads'a yükler.
 *  Yüklenen eklerin kimliği gizli "attachment" alanı olarak forma eklenir; yükleme sürerken form gönderilmez. */
export default function AttachmentPicker({ onBusy, maxPhotos = 5 }: { onBusy?: (busy: boolean) => void; maxPhotos?: number }) {
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState("");
  const photos = items.filter((i) => i.kind === "PHOTO" && !i.error);
  const videos = items.filter((i) => i.kind === "VIDEO" && !i.error);

  // Yükleme sürerken form gönderimi engellenir
  useEffect(() => { onBusy?.(items.some((i) => !i.id && !i.error)); }, [items, onBusy]);

  const patch = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)));

  function upload(it: Item) {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.upload.onprogress = (e) => e.lengthComputable && patch(it.key, { progress: Math.round((e.loaded / e.total) * 100) });
    xhr.onload = () => {
      let r: { id?: string; name?: string; error?: string } = {};
      try { r = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status === 200 && r.id) patch(it.key, { id: r.id, name: r.name, progress: 100 });
      else patch(it.key, { error: r.error || (xhr.status === 413 ? "Dosya çok büyük." : "Yükleme başarısız.") });
    };
    xhr.onerror = () => patch(it.key, { error: "Bağlantı hatası, tekrar deneyin." });
    xhr.send(it.file);
  }

  function add(files: FileList | null, kind: "PHOTO" | "VIDEO") {
    if (!files) return;
    setMsg("");
    const added: Item[] = [];
    let nPhotos = photos.length, nVideos = videos.length;
    for (const f of Array.from(files)) {
      if (kind === "PHOTO") {
        if (!PHOTO_TYPES.includes(f.type)) { setMsg(`“${f.name}” JPG, PNG veya WEBP olmalı.`); continue; }
        if (f.size > 5 * MB) { setMsg(`“${f.name}” 5 MB'tan büyük.`); continue; }
        if (nPhotos >= maxPhotos) { setMsg(`En fazla ${maxPhotos} fotoğraf ekleyebilirsiniz.${maxPhotos === 5 ? " (Doğrulanmış üyeler 10 fotoğraf ekleyebilir.)" : ""}`); break; }
        nPhotos++;
      } else {
        if (!VIDEO_EXT.test(f.name) && !f.type.startsWith("video/")) { setMsg(`“${f.name}” MP4, MOV veya WEBM olmalı.`); continue; }
        if (f.size > 50 * MB) { setMsg(`“${f.name}” 50 MB'tan büyük.`); continue; }
        if (nVideos >= 1) { setMsg("En fazla 1 video ekleyebilirsiniz."); break; }
        nVideos++;
      }
      added.push({ key: `${Date.now()}-${Math.random()}`, file: f, kind, progress: 0, preview: kind === "PHOTO" ? URL.createObjectURL(f) : undefined });
    }
    if (!added.length) return;
    setItems((cur) => [...cur, ...added]);
    added.forEach(upload);
  }

  async function remove(it: Item) {
    if (it.name) await fetch(`/api/uploads/${it.name}`, { method: "DELETE" }).catch(() => {});
    setItems((cur) => cur.filter((i) => i.key !== it.key));
  }

  const pick = "block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-semibold";
  return (
    <div className="space-y-4" data-testid="attachment-picker">
      <div>
        <label className="label">Fotoğraf (isteğe bağlı, en fazla {maxPhotos} adet, JPG/PNG/WEBP, her biri en fazla 5 MB)</label>
        <input type="file" name="photoPick" multiple accept="image/jpeg,image/png,image/webp" className={pick} disabled={photos.length >= 5}
          onChange={(e) => { add(e.target.files, "PHOTO"); e.target.value = ""; }} />
      </div>
      <div>
        <label className="label">Video (isteğe bağlı, en fazla 1 adet, MP4/MOV/WEBM, en fazla 50 MB)</label>
        <input type="file" name="videoPick" accept="video/mp4,video/quicktime,video/webm" className={pick} disabled={videos.length >= 1}
          onChange={(e) => { add(e.target.files, "VIDEO"); e.target.value = ""; }} />
      </div>
      {msg && <p className="text-sm text-rose-600">{msg}</p>}
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.key} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 text-sm">
              {it.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.preview} alt="" className="h-12 w-12 rounded-lg object-cover" />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100 text-xl">🎬</span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{it.file.name}</div>
                <div className={it.error ? "text-rose-600" : "text-slate-500"}>
                  {it.error ? it.error : it.id ? "✓ Yüklendi" : `Yükleniyor… %${it.progress}`}
                </div>
              </div>
              <button type="button" onClick={() => remove(it)} className="text-slate-400 hover:text-rose-600" aria-label="Kaldır">✕</button>
              {it.id && <input type="hidden" name="attachment" value={it.id} />}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-400">Fotoğraf ve videoda fatura, kimlik gibi kişisel bilgiler veya başkalarının yüzü görünüyorsa önce kapatın. Dosyalar moderatör onayından sonra yayınlanır; fotoğraflardan konum/cihaz bilgisi otomatik silinir.</p>
    </div>
  );
}
