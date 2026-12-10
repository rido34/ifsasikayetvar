"use client";

import { useState } from "react";

export default function TvVideoActions({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const published = status === "PUBLISHED";

  async function changeStatus() {
    const action = published ? "hide" : "publish";
    const prompt = published
      ? "Bu video halka açık IFSA TV sayfasından kaldırılacak. Dosya korunacak. Devam edilsin mi?"
      : "Bu video yeniden IFSA TV'de yayımlanacak. Devam edilsin mi?";
    if (!window.confirm(prompt)) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/tv/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "İşlem başarısız.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Beklenmeyen hata.");
      setBusy(false);
    }
  }

  async function removePermanently() {
    if (!window.confirm("Bu video ve yüklenen dosyası kalıcı olarak silinecek. Bu işlem geri alınamaz. Emin misin?")) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/tv/${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json() as { error?: string; storageWarning?: string };
      if (!response.ok) throw new Error(data.error || "Silme işlemi başarısız.");
      if (data.storageWarning) setMessage(data.storageWarning);
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Beklenmeyen hata.");
      setBusy(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" disabled={busy} onClick={changeStatus} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
      {busy ? "İşleniyor…" : published ? "Yayından kaldır" : "Yeniden yayımla"}
    </button>
    <button type="button" disabled={busy} onClick={removePermanently} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
      Kalıcı sil
    </button>
    {message && <span role="status" className="w-full text-xs text-red-700">{message}</span>}
  </div>;
}
