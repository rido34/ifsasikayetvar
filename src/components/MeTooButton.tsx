"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type S = { count: number; mine: boolean };

/**
 * "Bana da oldu" düğmesi. İyimser güncelleme + kısa bir pop animasyonu.
 * Giriş yoksa şikayet sayfasına dönüşle girişe yönlendirir. Yazarın kendi şikayetinde kilitlidir.
 * Oy verenlerin kimliği gösterilmez, yalnızca sayı.
 */
export default function MeTooButton({
  id, initial, loggedIn, isAuthor, size = "md", next,
}: { id: string; initial: S; loggedIn: boolean; isAuthor?: boolean; size?: "sm" | "md"; next?: string }) {
  const router = useRouter();
  const [s, setS] = useState<S>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pop, setPop] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function go() {
    if (busy) return;
    if (!loggedIn) {
      router.push(`/giris?next=${encodeURIComponent(next || `/sikayet/${id}`)}`);
      return;
    }
    if (isAuthor) { setErr("Kendi şikayetine “Bana da oldu” diyemezsin."); return; }
    const prev = s;
    const nextS: S = { mine: !s.mine, count: Math.max(0, s.count + (s.mine ? -1 : 1)) };
    setS(nextS); setErr(""); setBusy(true);
    if (!prev.mine) {
      setPop(true);
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(() => setPop(false), 500);
    }
    try {
      const r = await fetch("/api/banadaoldu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const j = (await r.json()) as S & { error?: string };
      if (!r.ok) {
        setS(prev);
        setErr(j.error || "Kaydedilemedi.");
        if (r.status === 401) router.push(`/giris?next=${encodeURIComponent(next || `/sikayet/${id}`)}`);
      } else setS({ count: j.count, mine: j.mine });
    } catch {
      setS(prev);
      setErr("Bağlantı hatası.");
    }
    setBusy(false);
  }

  const sm = size === "sm";
  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={go}
        disabled={busy || isAuthor}
        aria-pressed={s.mine}
        aria-label={`Bana da oldu, ${s.count} kişi`}
        title={isAuthor ? "Kendi şikayetine “Bana da oldu” diyemezsin." : loggedIn ? (s.mine ? "Geri al" : "Bana da oldu") : "Giriş yap, “Bana da oldu” de"}
        data-testid="metoo"
        data-count={s.count}
        data-mine={s.mine ? "1" : "0"}
        className={`metoo-btn ${pop ? "metoo-pop" : ""} inline-flex items-center gap-1.5 rounded-full border font-bold transition disabled:opacity-60 ${sm ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-sm"} ${
          s.mine ? "border-amber-400 bg-amber-100 text-amber-950" : "border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50"
        } ${isAuthor ? "cursor-not-allowed" : ""}`}
      >
        <span aria-hidden className="text-base leading-none">{s.mine ? "🙌" : "🙋"}</span>
        <span>Bana da oldu</span>
        <span className="tabular-nums opacity-80">· {s.count}</span>
      </button>
      {err && <span className="text-xs text-rose-600" data-testid="metoo-error">{err}</span>}
    </div>
  );
}
