import { SITE_NAME } from "@/config/site";
import { companyOptOut } from "@/app/actions/extra";
import { verifyCompanyUnsubToken } from "@/lib/notify";

export const metadata = { title: "Firma E-postaları", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; tamam?: string }> }) {
  const { e = "", t = "", tamam } = await searchParams;
  const valid = !!e && !!t && (await verifyCompanyUnsubToken(e, t));
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {tamam ? (
        <>
          <div className="text-5xl">✅</div>
          <h1 className="mt-4 text-2xl font-extrabold">Bu adrese artık e-posta göndermeyeceğiz</h1>
        </>
      ) : valid ? (
        <>
          <h1 className="text-2xl font-extrabold">{SITE_NAME} firma bildirimlerini durdur</h1>
          <p className="mt-2 text-sm text-slate-600"><b>{e}</b> adresine "hakkınızda şikayet var" e-postaları gönderilmesin mi?</p>
          <form action={companyOptOut} className="mt-6"><input type="hidden" name="e" value={e} /><input type="hidden" name="t" value={t} /><button className="btn-primary">Evet, durdur</button></form>
        </>
      ) : (
        <>
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-4 text-2xl font-extrabold">Link geçersiz</h1>
          <p className="mt-2 text-sm text-slate-600">Çıkmak için iletişim sayfasından bize yazabilirsiniz.</p>
        </>
      )}
    </div>
  );
}
