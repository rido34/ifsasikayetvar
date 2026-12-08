import Link from "next/link";
import { confirmVerification } from "@/app/actions/auth";
import { db } from "@/lib/db";
import { sha256Hex } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "E-posta Doğrulama", robots: { index: false } };

export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string; tamam?: string; gecersiz?: string }> }) {
  const { token = "", tamam, gecersiz } = await searchParams;
  // Link yalnızca GÖSTERİLİR; token ancak düğmeye basınca (POST) tüketilir. Böylece e-posta tarayıcıları linki açsa bile yanmaz.
  const row = token.length >= 32 ? await db.user.findUnique({ where: { verifyToken: await sha256Hex(token) }, select: { verifyExpires: true } }) : null;
  const valid = !!row && !!row.verifyExpires && row.verifyExpires.getTime() > Date.now();
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {tamam ? (
        <>
          <div className="text-5xl">✅</div>
          <h1 className="mt-4 text-2xl font-extrabold">E-posta adresiniz doğrulandı</h1>
          <Link href="/sikayet-yaz" className="btn-primary mt-6">Şikayet yaz</Link>
        </>
      ) : valid ? (
        <>
          <div className="text-5xl">📧</div>
          <h1 className="mt-4 text-2xl font-extrabold">E-posta adresinizi doğrulayın</h1>
          <form action={confirmVerification} className="mt-6"><input type="hidden" name="token" value={token} /><button className="btn-primary">Adresimi doğrula</button></form>
        </>
      ) : (
        <>
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-4 text-2xl font-extrabold">Doğrulama linki geçersiz, süresi dolmuş veya kullanılmış</h1>
          <Link href="/dogrula-bekleniyor" className="btn-outline mt-6">Yeni link iste</Link>
          {gecersiz && <span className="hidden">gecersiz</span>}
        </>
      )}
    </div>
  );
}
