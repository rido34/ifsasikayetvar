import { LoginForm } from "@/components/forms/AuthForms";
import { turnstileSiteKey } from "@/lib/turnstile";
export const metadata = { title: "Giriş Yap", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; sifre?: string }> }) {
  const { next, sifre } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-center text-2xl font-extrabold">Giriş Yap</h1>
      {sifre === "yenilendi" && <div className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-700" data-testid="reset-done">Şifreniz değiştirildi. Yeni şifrenizle giriş yapabilirsiniz.</div>}
      <LoginForm next={next} siteKey={turnstileSiteKey()} />
    </div>
  );
}
