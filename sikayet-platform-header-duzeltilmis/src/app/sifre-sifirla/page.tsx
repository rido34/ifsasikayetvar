import Link from "next/link";
import { db } from "@/lib/db";
import { sha256Hex } from "@/lib/util";
import { ResetForm } from "@/components/forms/AuthForms";
export const metadata = { title: "Yeni Şifre Belirle", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const row = token.length >= 32 ? await db.passwordReset.findUnique({ where: { tokenHash: await sha256Hex(token) } }) : null;
  const valid = !!row && !row.usedAt && row.expiresAt.getTime() > Date.now();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      {valid ? (
        <>
          <h1 className="mb-6 text-center text-2xl font-extrabold">Yeni Şifre Belirle</h1>
          <ResetForm token={token} />
        </>
      ) : (
        <div className="text-center">
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-4 text-2xl font-extrabold">Link geçersiz veya süresi dolmuş</h1>
          <p className="mt-2 text-sm text-slate-600">Şifre sıfırlama linkleri 1 saat geçerlidir ve yalnızca bir kez kullanılabilir.</p>
          <Link href="/sifremi-unuttum" className="btn-primary mt-6">Yeni link iste</Link>
        </div>
      )}
    </div>
  );
}
