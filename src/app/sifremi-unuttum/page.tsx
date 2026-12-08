import { ForgotForm } from "@/components/forms/AuthForms";
import { mailEnabled } from "@/lib/mail";
import { turnstileSiteKey } from "@/lib/turnstile";
export const metadata = { title: "Şifremi Unuttum" };
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 text-center text-2xl font-extrabold">Şifremi Unuttum</h1>
      <p className="mb-6 text-center text-sm text-slate-500">E-posta adresinizi yazın, şifrenizi sıfırlamanız için bir link gönderelim.</p>
      <ForgotForm siteKey={turnstileSiteKey()} mailOn={mailEnabled()} />
    </div>
  );
}
