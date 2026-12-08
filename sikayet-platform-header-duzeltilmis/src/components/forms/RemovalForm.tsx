"use client";
import { useActionState } from "react";
import { createRemovalRequest } from "@/app/actions/complaints";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";

export default function RemovalForm({ reasons, defaultUrl }: { reasons: string[]; defaultUrl?: string }) {
  const [state, action] = useActionState(createRemovalRequest, undefined);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Ad Soyad / Firma unvanı</label><input name="name" required className="input" /></div>
        <div><label className="label">E-posta</label><input name="email" type="email" required className="input" /></div>
      </div>
      <div><label className="label">Telefon (isteğe bağlı)</label><input name="phone" className="input" /></div>
      <div><label className="label">İlgili şikayetin linki</label><input name="complaintUrl" defaultValue={defaultUrl} required placeholder="https://…/sikayet/…" className="input" /></div>
      <div><label className="label">Talep sebebi</label>
        <select name="reason" required defaultValue="" className="input"><option value="" disabled>Seçin</option>{reasons.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      <div><label className="label">Açıklama</label><textarea name="details" required minLength={30} rows={6} className="input" placeholder="Hangi ifadenin neden hak ihlali oluşturduğunu açıklayın." /></div>
      <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" name="consent" required className="mt-1" /><span>Beyan ettiğim bilgilerin doğru olduğunu ve hak sahibi / yetkili olduğumu onaylıyorum.</span></label>
      <FormMessage state={state} />
      <SubmitButton>Talebi gönder</SubmitButton>
    </form>
  );
}
