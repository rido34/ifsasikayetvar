"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import type { AvatarStyle } from "@/lib/author";

const SIZE = 256;

// Fotoğrafı tarayıcıda ortadan kare kırpıp 256×256'ya küçültür ve yeniden kodlar (EXIF/GPS düşer), sonra yükler.
async function resize(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d")!;
  g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
  if (blob && blob.type === "image/webp") return blob;
  const jpg = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.88));
  if (!jpg) throw new Error("resize");
  return jpg;
}

export default function AvatarUpload({ avatarKey, style }: { avatarKey: string | null; style: AvatarStyle }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function send(method: "POST" | "DELETE", file?: File) {
    setBusy(true); setMsg({});
    try {
      let body: Blob | undefined;
      if (file) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Fotoğraf JPG, PNG veya WEBP olmalı.");
        if (file.size > 2 * 1024 * 1024) throw new Error("Fotoğraf en fazla 2 MB olabilir.");
        body = await resize(file);
      }
      const r = await fetch("/api/profil-foto", { method, body, headers: body ? { "Content-Type": "application/octet-stream" } : undefined });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) setMsg({ err: j.error || "İşlem başarısız." });
      else { setMsg({ ok: method === "POST" ? "Fotoğraf güncellendi." : "Fotoğraf kaldırıldı." }); router.refresh(); }
    } catch (e) {
      setMsg({ err: (e as Error).message && !/resize/.test((e as Error).message) ? (e as Error).message : "Fotoğraf işlenemedi, başka bir dosya deneyin." });
    } finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <div className="flex flex-wrap items-center gap-4" data-testid="avatar-upload">
      <Avatar avatarKey={avatarKey} style={style} className="h-20 w-20" />
      <div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void send("POST", f); }} />
          <label htmlFor="avatar-file" className={`btn-outline cursor-pointer ${busy ? "opacity-60" : ""}`}>{busy ? "Yükleniyor…" : avatarKey ? "Fotoğrafı değiştir" : "Fotoğraf yükle"}</label>
          {avatarKey && <button type="button" disabled={busy} onClick={() => void send("DELETE")} className="btn-outline text-rose-700">Kaldır</button>}
        </div>
        <p className="mt-1 text-xs text-slate-500">JPG, PNG veya WEBP, en fazla 2 MB. Otomatik kare kırpılır ve küçültülür.</p>
        <p aria-live="polite" className={`text-xs ${msg.err ? "text-rose-700" : "text-brand-700"}`}>{msg.err || msg.ok}</p>
      </div>
    </div>
  );
}
