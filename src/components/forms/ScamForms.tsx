"use client";
import { useActionState, useState } from "react";
import { submitScamObjection, submitScamReport } from "@/app/actions/dikkat";
import { FormMessage } from "@/components/Notice";
import Turnstile from "@/components/Turnstile";
import SubmitButton from "./SubmitButton";

const KINDS = [
  ["PHONE", "📞 Telefon numarası", "0532 123 45 67"],
  ["IBAN", "🏦 IBAN", "TR12 0006 1000 0000 1234 5678 90"],
  ["WEBSITE", "🌐 Web sitesi", "ornek-magaza.com"],
  ["SOCIAL", "📱 Sosyal medya hesabı / sayfa", "instagram.com/hesapadi veya @hesapadi"],
] as const;
const PLATFORMS = [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["x", "X (Twitter)"], ["telegram", "Telegram"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"], ["linkedin", "LinkedIn"], ["threads", "Threads"], ["diger", "Diğer"]];

export function ScamReportForm({ complaintRef = "" }: { complaintRef?: string }) {
  const [state, action] = useActionState(submitScamReport, undefined);
  const [kind, setKind] = useState<string>("PHONE");
  // React 19 form eylemlerinden sonra kontrolsüz alanları sıfırlar; hata durumunda yazılanlar kaybolmasın diye kontrollü alanlar
  const [v, setV] = useState({ value: "", complaints: complaintRef, note: "", platform: "instagram" });
  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })) });
  if (state?.ok) return <div data-testid="scam-report-ok"><FormMessage state={state} /></div>;
  const ph = KINDS.find((k) => k[0] === kind)?.[2];
  return (
    <form action={action} className="space-y-4" data-testid="scam-report-form">
      <fieldset>
        <legend className="label">Ne bildiriyorsun?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {KINDS.map(([k, l]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-sm font-semibold has-[:checked]:border-rose-500 has-[:checked]:bg-rose-50">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      {kind === "SOCIAL" && (
        <div><label className="label" htmlFor="sc-platform">Platform <span className="font-normal text-slate-400">(bağlantı yapıştırırsan gerekmez)</span></label>
          <select id="sc-platform" name="platform" className="input" {...bind("platform")}>{PLATFORMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      )}
      <div><label className="label" htmlFor="sc-value">Numara / IBAN / adres</label><input id="sc-value" name="value" required maxLength={200} className="input" placeholder={ph} autoComplete="off" {...bind("value")} /></div>
      <div>
        <label className="label" htmlFor="sc-complaints">İlgili şikayet bağlantıları <span className="font-normal text-slate-400">(en az 1, en çok 3)</span></label>
        <textarea id="sc-complaints" name="complaints" required rows={2} {...bind("complaints")} className="input" placeholder="https://ifsasikayetvar.com/sikayet/…" />
        <p className="mt-1 text-xs text-slate-500">Bildirimler yayındaki şikayetlere dayanmalı. Önce şikayetini yaz, yayınlanınca buraya bağlantısını ekle.</p>
      </div>
      <div><label className="label" htmlFor="sc-note">Not <span className="font-normal text-slate-400">(isteğe bağlı)</span></label><textarea id="sc-note" name="note" rows={2} maxLength={500} className="input" {...bind("note")} /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full !bg-rose-600 hover:!bg-rose-700">Bildir</SubmitButton>
      <p className="text-center text-xs text-slate-500">Bildirimler moderatör onayından sonra yayınlanır. Yanlış ya da kasıtlı bildirimler hukuki sorumluluk doğurabilir.</p>
    </form>
  );
}

export function ScamObjectionForm({ entryId, siteKey }: { entryId: string; siteKey?: string }) {
  const [state, action] = useActionState(submitScamObjection, undefined);
  const [v, setV] = useState({ name: "", email: "", message: "" });
  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })) });
  if (state?.ok) return <div data-testid="objection-ok"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="space-y-3" data-testid="objection-form">
      <input type="hidden" name="entryId" value={entryId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="ob-name">Ad soyad / unvan</label><input id="ob-name" name="name" required minLength={2} maxLength={80} className="input" autoComplete="name" {...bind("name")} /></div>
        <div><label className="label" htmlFor="ob-email">E-posta</label><input id="ob-email" name="email" type="email" required maxLength={120} className="input" autoComplete="email" {...bind("email")} /></div>
      </div>
      <div><label className="label" htmlFor="ob-msg">Açıklama</label><textarea id="ob-msg" name="message" required minLength={20} maxLength={3000} rows={4} className="input" {...bind("message")} placeholder="Bu kaydın neden hatalı olduğunu açıklayın (ör. numara/hesap size ait ve sorun çözüldü). Destekleyici bilgi ekleyebilirsiniz." /></div>
      <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton className="btn-outline w-full">İtiraz / kaldırma talebi gönder</SubmitButton>
    </form>
  );
}
