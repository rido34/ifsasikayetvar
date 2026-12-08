"use client";
import { useState } from "react";

type Doc = { id: string; originalName: string; size: number };

/** Sahiplenme belgeleri: seçilen her dosya hemen (gizli) yüklenir; dönen id'ler `doc` gizli alanlarıyla forma eklenir. */
export default function ClaimDocPicker() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function add(file: File) {
    setErr("");
    if (file.size > 5 * 1024 * 1024) return setErr("Belge en fazla 5 MB olabilir.");
    setBusy(true);
    try {
      const r = await fetch("/api/firma-belge", { method: "POST", body: file, headers: { "Content-Type": "application/octet-stream", "x-file-name": encodeURIComponent(file.name) } });
      const j = (await r.json().catch(() => ({}))) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
      if (!r.ok) setErr(j.error || "Belge yüklenemedi.");
      else setDocs((d) => [...d, { id: j.id, originalName: j.originalName, size: j.size }]);
    } catch { setErr("Bağlantı hatası, tekrar deneyin."); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    setDocs((d) => d.filter((x) => x.id !== id));
    await fetch(`/api/firma-belge?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <div data-testid="claim-docs">
      <label className="label">Doğrulama belgesi (isteğe bağlı, önerilir)</label>
      <p className="text-xs text-slate-500">İmza sirküleri, vergi levhası veya firma yetki yazısı. PDF, JPG, PNG veya WEBP; en çok 3 dosya, her biri 5 MB. Belgeler <b>herkese kapalıdır</b>, yalnızca yöneticilerimiz doğrulama için görür.</p>
      {docs.map((d) => (
        <div key={d.id} className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
          <input type="hidden" name="doc" value={d.id} />
          <span aria-hidden>📎</span><span className="min-w-0 flex-1 truncate">{d.originalName}</span>
          <span className="text-xs text-slate-400">{Math.max(1, Math.round(d.size / 1024))} KB</span>
          <button type="button" onClick={() => void remove(d.id)} className="text-xs font-semibold text-rose-600">Kaldır</button>
        </div>
      ))}
      {docs.length < 3 && (
        <>
          <input type="file" id="claim-doc-file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void add(f); }} />
          <label htmlFor="claim-doc-file" className={`btn-outline mt-2 cursor-pointer ${busy ? "opacity-60" : ""}`}>{busy ? "Yükleniyor…" : "＋ Belge ekle"}</label>
        </>
      )}
      {err && <p className="mt-2 text-xs text-rose-700" role="alert">{err}</p>}
    </div>
  );
}
