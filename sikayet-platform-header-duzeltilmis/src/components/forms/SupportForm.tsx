"use client";
import { useActionState } from "react";
import { submitSupportTicket } from "@/app/actions/mavitik";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";

export default function SupportForm() {
  const [state, action] = useActionState(submitSupportTicket, undefined);
  if (state?.ok) return <div data-testid="support-ok"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="space-y-4" data-testid="support-form">
      <div><label className="label" htmlFor="sp-subject">Konu</label><input id="sp-subject" name="subject" required minLength={3} maxLength={120} className="input" /></div>
      <div><label className="label" htmlFor="sp-message">Mesajın</label><textarea id="sp-message" name="message" required minLength={10} maxLength={3000} rows={6} className="input" placeholder="Sorunu ya da isteğini yaz. Şifre, kart numarası gibi bilgileri yazma." /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Gönder</SubmitButton>
    </form>
  );
}
