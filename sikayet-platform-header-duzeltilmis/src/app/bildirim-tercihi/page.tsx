import Link from "next/link";
import { unsubscribeEmail } from "@/app/actions/auth";
import { verifyUnsubToken } from "@/lib/notify";
export const metadata = { title: "E-posta Bildirimleri", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; tamam?: string; gecersiz?: string }> }) {
  const { u = "", t = "", tamam, gecersiz } = await searchParams;
  const valid = !!u && !!t && (await verifyUnsubToken(u, t));
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {tamam ? (
        <>
          <div className="text-5xl">✅</div>
          <h1 className="mt-4 text-2xl font-extrabold">E-posta bildirimleri kapatıldı</h1>
          <p className="mt-2 text-sm text-slate-600">Bildirimler sitede görünmeye devam eder. Dilediğiniz zaman profilinizden tekrar açabilirsiniz.</p>
          <Link href="/profil" className="btn-outline mt-6">Profilime git</Link>
        </>
      ) : valid ? (
        <>
          <h1 className="text-2xl font-extrabold">E-posta bildirimlerini durdur</h1>
          <p className="mt-2 text-sm text-slate-600">Şikayet ve yorum bildirimlerini e-postayla almayı bırakmak istiyor musunuz?</p>
          <form action={unsubscribeEmail} className="mt-6"><input type="hidden" name="u" value={u} /><input type="hidden" name="t" value={t} /><button className="btn-primary">Evet, durdur</button></form>
        </>
      ) : (
        <>
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-4 text-2xl font-extrabold">Link geçersiz{gecersiz ? "" : ""}</h1>
          <p className="mt-2 text-sm text-slate-600">Tercihlerinizi giriş yaptıktan sonra profilinizden değiştirebilirsiniz.</p>
          <Link href="/profil" className="btn-outline mt-6">Profilime git</Link>
        </>
      )}
    </div>
  );
}
