"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import CompanyAvatar from "@/components/CompanyAvatar";

/** Firma logosu yükle / kaldır. `companyId` yalnızca yönetici içindir (firma yetkilisi için sunucu kendi firmasını kullanır). */
export default function LogoUpload({ name, logoKey, companyId }: { name: string; logoKey: string | null; companyId?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const url = `/api/firma-logo${companyId ? `?firma=${encodeURIComponent(companyId)}` : ""}`;

  async function send(method: "POST" | "DELETE", file?: File) {
    setBusy(true); setMsg({});
    try {
      const r = await fetch(url, { method, body: file, headers: file ? { "Content-Type": "application/octet-stream" } : undefined });
      const j = (await r.json().catch(() => ({}))) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
      if (!r.ok) setMsg({ err: j.error || "İşlem başarısız." });
      else { setMsg({ ok: method === "POST" ? "Logo güncellendi." : "Logo kaldırıldı." }); router.refresh(); }
    } catch { setMsg({ err: "Bağlantı hatası, tekrar deneyin." }); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <div className="card mt-6 p-4 text-sm" data-testid="logo-upload">
      <div className="label">Firma logosu</div>
      <p className="text-xs text-slate-500">Firma sayfanızda ve listelerde görünür. JPG, PNG veya WEBP, en fazla 2 MB. Kare ya da yatay, şeffaf arka planlı logolar iyi görünür.</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <CompanyAvatar name={name} logoKey={logoKey} className="h-16 w-16 rounded-2xl text-2xl" tone="bg-brand-50 text-brand-700" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="logo-file" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (f.size > 2 * 1024 * 1024) setMsg({ err: "Logo en fazla 2 MB olabilir." }); else void send("POST", f); } }}
          />
          <label htmlFor="logo-file" className={`btn-outline cursor-pointer ${busy ? "opacity-60" : ""}`}>{busy ? "Yükleniyor…" : logoKey ? "Logoyu değiştir" : "Logo yükle"}</label>
          {logoKey && <button type="button" disabled={busy} onClick={() => void send("DELETE")} className="btn-outline text-rose-700">Kaldır</button>}
        </div>
      </div>
      <p aria-live="polite" className={`mt-2 text-xs ${msg.err ? "text-rose-700" : "text-brand-700"}`}>{msg.err || msg.ok}</p>
    </div>
  );
}
