"use client";
import { useActionState, useState } from "react";
import { submitFirmPremiumRequest } from "@/app/actions/firmapremium";
import { FormMessage } from "@/components/Notice";
import SubmitButton from "./SubmitButton";

export default function FirmPremiumRequestForm({ defaultName, plan, period }: { defaultName?: string; plan: string; period: string }) {
  const [state, action] = useActionState(submitFirmPremiumRequest, undefined);
  const [v, setV] = useState({ orderNo: "", payerName: defaultName ?? "", note: "" });
  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })) });
  if (state?.ok) return <div data-testid="firmpremium-ok"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="space-y-4" data-testid="firmpremium-form">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={period} />
      <div>
        <label className="label" htmlFor="fp-order">Shopier sipariş numarası</label>
        <input id="fp-order" name="orderNo" required minLength={4} maxLength={40} className="input" placeholder="Ör. 123456789" autoComplete="off" {...bind("orderNo")} />
        <p className="mt-1 text-xs text-slate-500">Shopier’in ödeme sonrası e-postasında / “Siparişlerim” sayfasında yazar.</p>
      </div>
      <div>
        <label className="label" htmlFor="fp-name">Ödemede kullanılan ad soyad / unvan</label>
        <input id="fp-name" name="payerName" required minLength={2} maxLength={120} className="input" autoComplete="organization" {...bind("payerName")} />
      </div>
      <div>
        <label className="label" htmlFor="fp-note">Not <span className="font-normal text-slate-400">(isteğe bağlı)</span></label>
        <textarea id="fp-note" name="note" rows={2} maxLength={300} className="input" {...bind("note")} />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full !bg-rose-600 hover:!bg-rose-700">Ödemeyi yaptım, başvur</SubmitButton>
    </form>
  );
}
