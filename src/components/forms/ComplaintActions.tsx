"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { addReply, markResolved, reportComplaint } from "@/app/actions/complaints";
import { addComment, reportComment } from "@/app/actions/extra";
import Turnstile from "@/components/Turnstile";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";
import { fillTemplate } from "@/lib/premium";

export function ReplyForm({ complaintId, asCompany, companyName, templates = [] }: { complaintId: string; asCompany: boolean; companyName?: string; templates?: { id: string; title: string; body: string }[] }) {
  const [state, action] = useActionState(addReply, undefined);
  const [body, setBody] = useState("");
  useEffect(() => { if (state?.ok) setBody(""); }, [state]);
  // Premium firma: kayıtlı cevap şablonundan ekle ({musteri}/{firma} yer tutucuları doldurulur; şikayetçi adı kullanılmaz)
  const fill = (t: string) => fillTemplate(t, companyName ?? "");
  return (
    <form action={action} className="card space-y-3 p-5" data-testid="reply-form">
      <input type="hidden" name="complaintId" value={complaintId} />
      <label className="label" htmlFor={`reply-${complaintId}`}>{asCompany ? `${companyName} adına cevap yaz` : "Şikayetinize ek yazın / firmaya cevap verin"}</label>
      {asCompany && templates.length > 0 && (
        <select className="input" defaultValue="" aria-label="Cevap şablonu ekle" data-testid="reply-template" onChange={(e) => { const t = templates.find((x) => x.id === e.target.value); if (t) setBody((b) => (b.trim() ? `${b.trimEnd()}\n\n` : "") + fill(t.body)); e.target.value = ""; }}>
          <option value="">📝 Şablondan ekle…</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      )}
      <textarea id={`reply-${complaintId}`} name="body" required minLength={5} rows={4} className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder={asCompany ? "Müşterinize çözüm önerinizi yazın…" : "Gelişmeleri yazın…"} />
      <FormMessage state={state} />
      <SubmitButton>{asCompany ? "Firma cevabını yayınla" : "Gönder"}</SubmitButton>
    </form>
  );
}

export function ResolveForm({ complaintId }: { complaintId: string }) {
  const [state, action] = useActionState(markResolved, undefined);
  const [rating, setRating] = useState(0);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="card space-y-3 border-brand-200 bg-brand-50/50 p-5" data-testid="resolve-form">
      <input type="hidden" name="complaintId" value={complaintId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="font-semibold">Sorununuz çözüldü mü?</div>
      <p className="text-sm text-slate-600">Çözüldüyse işaretleyin ve firmanın cevabını puanlayın.</p>
      <div className="flex gap-1 text-3xl" role="radiogroup" aria-label="Puan">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={`${n} yıldız`} onClick={() => setRating(n)} className={n <= rating ? "text-amber-400" : "text-slate-300"}>★</button>
        ))}
      </div>
      <FormMessage state={state} />
      <SubmitButton>✓ Çözüldü olarak işaretle</SubmitButton>
    </form>
  );
}

export function ReportForm({ complaintId, reasons }: { complaintId: string; reasons: string[] }) {
  const [state, action] = useActionState(reportComplaint, undefined);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-slate-500 hover:text-rose-600">🚩 Şikayeti bildir</summary>
      {state?.ok ? <div className="mt-3"><FormMessage state={state} /></div> : (
        <form action={action} className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <input type="hidden" name="complaintId" value={complaintId} />
          <select name="reason" required className="input" defaultValue="">
            <option value="" disabled>Sebep seçin</option>
            {reasons.map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea name="details" rows={3} className="input" placeholder="Açıklama (isteğe bağlı)" />
          <FormMessage state={state} />
          <SubmitButton className="btn-danger">Bildir</SubmitButton>
        </form>
      )}
    </details>
  );
}

export function CommentForm({ complaintId, siteKey, max, defaultAnonymous = false }: { complaintId: string; siteKey?: string; max: number; defaultAnonymous?: boolean }) {
  const [state, action] = useActionState(addComment, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-3 p-5" data-testid="comment-form">
      <input type="hidden" name="complaintId" value={complaintId} />
      <label className="label">Yorum yaz</label>
      <textarea name="body" required minLength={2} maxLength={max} rows={4} className="input" placeholder="Düşüncenizi veya benzer deneyiminizi yazın…" />
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600" data-testid="anonymous-option">
        <input type="checkbox" name="anonymous" defaultChecked={defaultAnonymous} className="h-4 w-4" /> Anonim paylaş <span className="text-xs text-slate-400">(adın görünmez, “Anonim Üye” yazar)</span>
      </label>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton>Yorumu gönder</SubmitButton>
    </form>
  );
}

export function CommentReportForm({ commentId, reasons }: { commentId: string; reasons: string[] }) {
  const [state, action] = useActionState(reportComment, undefined);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-slate-400 hover:text-rose-600">🚩 Bildir</summary>
      {state?.ok ? <div className="mt-2"><FormMessage state={state} /></div> : (
        <form action={action} className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <input type="hidden" name="commentId" value={commentId} />
          <select name="reason" required className="input" defaultValue="">
            <option value="" disabled>Sebep seçin</option>
            {reasons.map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea name="details" rows={2} className="input" placeholder="Açıklama (isteğe bağlı)" />
          <FormMessage state={state} />
          <SubmitButton className="btn-danger">Bildir</SubmitButton>
        </form>
      )}
    </details>
  );
}
