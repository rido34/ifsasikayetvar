import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import ClaimForm from "@/components/forms/ClaimForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma sayfasını sahiplen" };

export default async function Claim({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/firma/${slug}/sahiplen`);
  const f = await db.company.findUnique({ where: { slug } });
  if (!f) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-extrabold">{f.name} sayfasını sahiplen</h1>
      <p className="mt-2 text-sm text-slate-600">
        Firma yetkilisiyseniz başvurun. Yöneticilerimiz bilgilerinizi doğruladıktan sonra hesabınız <b>işletme hesabına</b> dönüşür ve
        şikayetlere firma adına herkese açık cevap verebilirsiniz.
      </p>
      {f.claimed ? (
        <div className="card mt-6 p-5 text-sm">Bu sayfa zaten sahiplenilmiş. Hata olduğunu düşünüyorsanız <Link href="/icerik-kaldirma" className="text-brand-700">bize yazın</Link>.</div>
      ) : user.companyId ? (
        <div className="card mt-6 p-5 text-sm">Hesabınız zaten bir firmaya bağlı.</div>
      ) : (
        <ClaimForm companyId={f.id} defaultName={user.name} defaultEmail={user.email} />
      )}
    </div>
  );
}
