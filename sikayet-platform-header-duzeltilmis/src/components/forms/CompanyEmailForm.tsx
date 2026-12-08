"use client";
import { useActionState } from "react";
import { setMyCompanyContactEmail } from "@/app/actions/extra";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";

export default function CompanyEmailForm({ current }: { current?: string | null }) {
  const [state, action] = useActionState(setMyCompanyContactEmail, undefined);
  return (
    <form action={action} className="card mt-6 space-y-2 p-4 text-sm" data-testid="company-email-form">
      <label className="label">Firma iletişim e-postası (isteğe bağlı)</label>
      <p className="text-xs text-slate-500">Firmanız hakkında yeni bir şikayet yayınlandığında bu adrese bilgilendirme gönderilir. Boş bırakırsanız e-posta gönderilmez.</p>
      <div className="flex flex-wrap gap-2">
        <input name="contactEmail" type="email" defaultValue={current ?? ""} placeholder="ornek@firma.com" className="input min-w-60 flex-1" />
        <SubmitButton className="btn-outline">Kaydet</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
