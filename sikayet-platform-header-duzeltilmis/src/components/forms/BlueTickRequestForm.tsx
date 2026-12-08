"use client";
import { useActionState } from "react";
import { submitBlueTickRequest } from "@/app/actions/mavitik";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";

export default function BlueTickRequestForm({ defaultName }: { defaultName?: string }) {
  const [state, action] = useActionState(submitBlueTickRequest, undefined);
  if (state?.ok) return <div data-testid="bluetick-ok"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="space-y-4" data-testid="bluetick-form">
      <div>
        <label className="label" htmlFor="bt-order">Shopier sipariş numarası</label>
        <input id="bt-order" name="orderNo" required minLength={4} maxLength={40} className="input" placeholder="Ör. 123456789" autoComplete="off" />
        <p className="mt-1 text-xs text-slate-500">Shopier’in ödeme sonrası e-postasında / “Siparişlerim” sayfasında yazar.</p>
      </div>
      <div>
        <label className="label" htmlFor="bt-name">Ödemede kullandığın ad soyad</label>
        <input id="bt-name" name="payerName" required minLength={2} maxLength={80} defaultValue={defaultName} className="input" autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="bt-note">Not <span className="font-normal text-slate-400">(isteğe bağlı)</span></label>
        <textarea id="bt-note" name="note" rows={2} maxLength={300} className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Ödemeyi yaptım, başvur</SubmitButton>
    </form>
  );
}
