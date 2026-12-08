"use client";
import { useActionState } from "react";
import { claimCompany } from "@/app/actions/complaints";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";
import ClaimDocPicker from "./ClaimDocPicker";

export default function ClaimForm({ companyId, defaultName, defaultEmail }: { companyId: string; defaultName: string; defaultEmail: string }) {
  const [state, action] = useActionState(claimCompany, undefined);
  if (state?.ok) return <div className="mt-6"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      <input type="hidden" name="companyId" value={companyId} />
      <div><label className="label">Yetkili ad soyad</label><input name="contactName" defaultValue={defaultName} required className="input" /></div>
      <div><label className="label">Firmadaki göreviniz</label><input name="position" required placeholder="Örn. Müşteri Hizmetleri Müdürü" className="input" /></div>
      <div><label className="label">Kurumsal telefon</label><input name="phone" required placeholder="0212 000 00 00" className="input" /></div>
      <div><label className="label">Kurumsal e-posta</label><input name="workEmail" type="email" defaultValue={defaultEmail} required className="input" /></div>
      <div><label className="label">Not (vergi no, web sitesi vb.)</label><textarea name="note" rows={3} className="input" /></div>
      <ClaimDocPicker />
      <FormMessage state={state} />
      <SubmitButton>Başvuruyu gönder</SubmitButton>
    </form>
  );
}
