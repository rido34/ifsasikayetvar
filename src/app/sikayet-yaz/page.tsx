import { photoLimit } from "@/lib/media";
import { isVerified } from "@/lib/verified";
import Link from "next/link";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { uploadsEnabled } from "@/lib/storage";
import { canInteract } from "@/lib/access";
import { turnstileSiteKey } from "@/lib/turnstile";
import ComplaintForm from "@/components/forms/ComplaintForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Üyeliksiz Şikayet Yaz", description: "Üye olmadan şikayetinizi gönderin. Şikayetiniz yönetici onayından sonra yayınlanır." };

export default async function WritePage({ searchParams }: { searchParams: Promise<{ firma?: string }> }) {
  const { firma } = await searchParams;
  const user = await currentUser();
  const [categories, company] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    firma ? db.company.findUnique({ where: { id: firma }, select: { id: true, name: true } }) : null,
  ]);
  const guestMode = !user;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">Şikayetini Üye Olmadan Paylaş</h1>
      <p className="mt-1 text-slate-500">Hesap açman gerekmez. Gönderin önce yönetici incelemesine düşer.</p>
      {user && !canInteract(user) ? (
        <div className="card mt-6 p-6 text-sm">
          Şikayet yazabilmek için önce e-posta adresinizi doğrulamalısınız. <Link href="/dogrula-bekleniyor" className="font-semibold text-brand-700">Doğrulama sayfasına git →</Link>
        </div>
      ) : (
        <div className="mt-6">
          <ComplaintForm categories={categories} initialCompany={company} uploadsEnabled={uploadsEnabled() && !guestMode} siteKey={turnstileSiteKey()} defaultAnonymous={guestMode || !!user?.anonymousDefault} maxPhotos={photoLimit(isVerified(user?.verifiedUntil))} guestMode={guestMode} />
        </div>
      )}
    </div>
  );
}
