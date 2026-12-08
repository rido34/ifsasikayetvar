import { SignupForm } from "@/components/forms/AuthForms";
import { turnstileSiteKey } from "@/lib/turnstile";
export const metadata = { title: "Üye Ol", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 text-center text-2xl font-extrabold">Üye Ol</h1>
      <p className="mb-6 text-center text-sm text-slate-500">Şikayet yazmak ve takip etmek için ücretsiz hesap oluştur.</p>
      <SignupForm siteKey={turnstileSiteKey()} />
    </div>
  );
}
