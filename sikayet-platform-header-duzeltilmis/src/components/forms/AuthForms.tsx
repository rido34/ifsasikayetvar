"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, requestPasswordReset, resetPassword, signup } from "@/app/actions/auth";
import { FormMessage } from "@/components/Notice";
import Turnstile from "@/components/Turnstile";
import SubmitButton from "./SubmitButton";

export function LoginForm({ next, siteKey }: { next?: string; siteKey?: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      {next && <input type="hidden" name="next" value={next} />}
      <div><label className="label">E-posta</label><input name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label">Şifre</label><input name="password" type="password" required className="input" autoComplete="current-password" /></div>
      <div className="text-right text-sm"><Link href="/sifremi-unuttum" className="font-semibold text-brand-700">Şifremi unuttum</Link></div>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Giriş Yap</SubmitButton>
      <p className="text-center text-sm text-slate-500">Hesabın yok mu? <Link href="/kayit" className="font-semibold text-brand-700">Üye ol</Link></p>
    </form>
  );
}

export function SignupForm({ siteKey }: { siteKey?: string }) {
  const [state, action] = useActionState(signup, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <div><label className="label">Ad Soyad</label><input name="name" required minLength={2} className="input" autoComplete="name" /></div>
      <div><label className="label">E-posta</label><input name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label">Şifre (en az 8 karakter)</label><input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div>
        <label className="label" htmlFor="signup-phone">Cep telefonu <span className="font-normal text-slate-400">(isteğe bağlı)</span></label>
        <input id="signup-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="05XX XXX XX XX" pattern="[0-9+ ()\-]{10,20}" className="input" data-testid="signup-phone" />
        <p className="mt-1 text-xs text-slate-500" data-testid="phone-kvkk-note">🔒 KVKK: Telefonun yalnızca hesap güvenliği ve gerektiğinde seninle iletişim için saklanır; hiçbir zaman herkese açık gösterilmez ve üçüncü kişilerle paylaşılmaz. Ayrıntılar: <Link href="/yasal/kvkk" target="_blank" className="underline">KVKK Aydınlatma Metni</Link>.</p>
      </div>
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" name="kvkk" required className="mt-1" />
        <span><Link href="/yasal/kvkk" target="_blank" className="text-brand-700 underline">KVKK Aydınlatma Metni</Link>'ni okudum, <Link href="/yasal/kullanim-kosullari" target="_blank" className="text-brand-700 underline">Kullanım Koşulları</Link>'nı kabul ediyorum.</span>
      </label>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Üye Ol</SubmitButton>
      <p className="text-center text-sm text-slate-500">Zaten üye misin? <Link href="/giris" className="font-semibold text-brand-700">Giriş yap</Link></p>
    </form>
  );
}

export function ForgotForm({ siteKey, mailOn }: { siteKey?: string; mailOn: boolean }) {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="card space-y-4 p-6">
      {!mailOn && (
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          E-posta gönderimi şu anda kapalı olduğundan şifre sıfırlama linki gönderilemiyor. Yardım için <Link href="/iletisim" className="font-semibold underline">İletişim</Link> sayfasından bize yazın.
        </div>
      )}
      <div><label className="label">Hesabınızın e-posta adresi</label><input name="email" type="email" required className="input" autoComplete="email" disabled={!mailOn} /></div>
      <Turnstile siteKey={siteKey} resetKey={state} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" disabled={!mailOn}>Sıfırlama linki gönder</SubmitButton>
      <p className="text-center text-sm text-slate-500"><Link href="/giris" className="font-semibold text-brand-700">Giriş sayfasına dön</Link></p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <input type="hidden" name="token" value={token} />
      <div><label className="label">Yeni şifre (en az 8 karakter)</label><input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div><label className="label">Yeni şifre (tekrar)</label><input name="password2" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Şifreyi değiştir</SubmitButton>
    </form>
  );
}
