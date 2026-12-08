"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const W = 1200, H = 400;

// Fotoğrafı tarayıcıda 3:1 oranında ortadan kırpıp 1200×400'e küçültür ve yeniden kodlar (EXIF/GPS düşer), sonra yükler.
async function resize(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const ratio = W / H;
  let sw = bmp.width, sh = bmp.width / ratio;
  if (sh > bmp.height) { sh = bmp.height; sw = bmp.height * ratio; }
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, W, H);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.82));
  if (blob && blob.type === "image/webp") return blob;
  const jpg = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
  if (!jpg) throw new Error("resize");
  return jpg;
}

export default function CoverUpload({ coverKey, endpoint = "/api/profil-kapak", label = "Kapak fotoğrafı", testId = "cover-upload" }: { coverKey: string | null; endpoint?: string; label?: string; testId?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const fileId = testId === "cover-upload" ? "cover-file" : `${testId}-file`;
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function send(method: "POST" | "DELETE", file?: File) {
    setBusy(true); setMsg({});
    try {
      let body: Blob | undefined;
      if (file) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Fotoğraf JPG, PNG veya WEBP olmalı.");
        if (file.size > 12 * 1024 * 1024) throw new Error("Fotoğraf çok büyük (en fazla 12 MB seçilebilir).");
        body = await resize(file);
      }
      const r = await fetch(endpoint, { method, body, headers: body ? { "Content-Type": "application/octet-stream" } : undefined });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) setMsg({ err: j.error || "İşlem başarısız." });
      else { setMsg({ ok: method === "POST" ? "Kapak güncellendi." : "Kapak kaldırıldı." }); router.refresh(); }
    } catch (e) {
      setMsg({ err: (e as Error).message && !/resize/.test((e as Error).message) ? (e as Error).message : "Fotoğraf işlenemedi, başka bir dosya deneyin." });
    } finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <div data-testid={testId}>
      <div className="label">{label}</div>
      {coverKey && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/kapak/${coverKey}`} alt={label} className="mb-2 aspect-[3/1] w-full rounded-xl border border-slate-200 object-cover" />
      )}
      <div className="flex flex-wrap gap-2">
        <input ref={input} id={fileId} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void send("POST", f); }} />
        <label htmlFor={fileId} className={`btn-outline cursor-pointer ${busy ? "opacity-60" : ""}`}>{busy ? "Yükleniyor…" : coverKey ? "Kapağı değiştir" : "Kapak yükle"}</label>
        {coverKey && <button type="button" disabled={busy} onClick={() => void send("DELETE")} className="btn-outline text-rose-700">Kaldır</button>}
      </div>
      <p className="mt-1 text-xs text-slate-500">JPG, PNG veya WEBP. Otomatik 3:1 kırpılır ve küçültülür (en çok 3 MB).</p>
      <p aria-live="polite" className={`text-xs ${msg.err ? "text-rose-700" : "text-brand-700"}`}>{msg.err || msg.ok}</p>
    </div>
  );
}
