"use client";
import { useState } from "react";

type S = { likes: number; dislikes: number; mine: 0 | 1 | -1 };

export default function VoteButtons({ type, id, initial, loggedIn, size = "md" }: { type: "COMPLAINT" | "COMMENT"; id: string; initial: S; loggedIn: boolean; size?: "sm" | "md" }) {
  const [s, setS] = useState<S>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function vote(value: 1 | -1) {
    if (busy) return;
    if (!loggedIn) { setErr("Oy vermek için giriş yapın."); return; }
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, id, value }) });
      const j = (await r.json()) as S & { error?: string };
      if (!r.ok) setErr(j.error || "Oy verilemedi.");
      else setS(j);
    } catch { setErr("Bağlantı hatası."); }
    setBusy(false);
  }

  const base = `inline-flex items-center gap-1 rounded-full border px-3 ${size === "sm" ? "py-0.5 text-xs" : "py-1 text-sm"} font-semibold transition disabled:opacity-60`;
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid={`vote-${type.toLowerCase()}-${id}`}>
      <button type="button" disabled={busy} onClick={() => vote(1)} aria-pressed={s.mine === 1} data-testid="like"
        className={`${base} ${s.mine === 1 ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:border-brand-500"}`}>
        👍 Beğen <span data-testid="likes">{s.likes}</span>
      </button>
      <button type="button" disabled={busy} onClick={() => vote(-1)} aria-pressed={s.mine === -1} data-testid="dislike"
        className={`${base} ${s.mine === -1 ? "border-rose-400 bg-rose-50 text-rose-700" : "border-slate-200 text-slate-600 hover:border-rose-400"}`}>
        👎 Beğenme <span data-testid="dislikes">{s.dislikes}</span>
      </button>
      {err && <span className="text-xs text-rose-600">{err}</span>}
    </div>
  );
}
