import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { resendVerification } from "@/app/actions/auth";
import { mailEnabled } from "@/lib/mail";

export const dynamic = "force-dynamic";
export default async function Pending({ searchParams }: { searchParams: Promise<{ tekrar?: string; hata?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/giris");
  const { tekrar, hata } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {user.emailVerified || !mailEnabled() ? (
        <>
          <h1 className="text-2xl font-extrabold">{user.emailVerified ? "E-postanız zaten doğrulanmış" : "E-posta doğrulaması şu an gerekmiyor"}</h1>
          <Link href="/sikayet-yaz" className="btn-primary mt-6">Şikayet yaz</Link>
        </>
      ) : (
        <>
          <div className="text-5xl">📧</div>
          <h1 className="mt-4 text-2xl font-extrabold">E-postanı doğrula</h1>
          <p className="mt-2 text-slate-600"><b>{user.email}</b> adresine bir doğrulama linki gönderdik (24 saat geçerli).{tekrar && " (Yeni link gönderildi.)"}</p>
          <p className="mt-2 text-sm text-slate-500">Doğrulayana kadar giriş yapabilirsiniz ama şikayet, cevap, yorum yazamaz ve oy veremezsiniz.</p>
          {hata && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{hata}</div>}
          <form action={resendVerification} className="mt-6"><button className="btn-outline" data-testid="resend">Linki tekrar gönder</button></form>
        </>
      )}
    </div>
  );
}
