"use client";
import { useActionState } from "react";
import { sendContact } from "@/app/actions/extra";
import { FormMessage } from "@/components/Notice";
import Turnstile from "@/components/Turnstile";
import SubmitButton from "./SubmitButton";

export default function ContactForm({ siteKey, defaultName, defaultEmail }: { siteKey?: string; defaultName?: string; defaultEmail?: string }) {
  const [state, action] = useActionState(sendContact, undefined);
  if (state?.ok) return <div data-testid="contact-ok"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="card space-y-4 p-6" data-testid="contact-form">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Ad Soyad</label><input name="name" required minLength={2} defaultValue={defaultName} className="input" autoComplete="name" /></div>
        <div><label className="label">E-posta</label><input name="email" type="email" required defaultValue={defaultEmail} className="input" autoComplete="email" /></div>
      </div>
      <div><label className="label">Konu</label><input name="subject" required minLength={3} maxLength={120} className="input" /></div>
      <div><label className="label">Mesajınız</label><textarea name="message" required minLength={20} maxLength={5000} rows={6} className="input" /></div>
      {/* Bal küpü: insanlara görünmez, botlar doldurur */}
      <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton>Gönder</SubmitButton>
    </form>
  );
}
