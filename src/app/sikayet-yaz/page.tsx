import { photoLimit } from "@/lib/media";
import { isVerified } from "@/lib/verified";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { uploadsEnabled } from "@/lib/storage";
import { canInteract } from "@/lib/access";
import { turnstileSiteKey } from "@/lib/turnstile";
import ComplaintForm from "@/components/forms/ComplaintForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Firma Şikayeti Yaz", description: "Yaşadığınız sorunu anlatın: firma şikayetinizi ücretsiz yazın, fotoğraf/video ekleyin, firmanın cevabını takip edin." };

export default async function WritePage({ searchParams }: { searchParams: Promise<{ firma?: string }> }) {
  const { firma } = await searchParams;
  const user = await requireUser(`/sikayet-yaz${firma ? `?firma=${firma}` : ""}`);
  const [categories, company] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    firma ? db.company.findUnique({ where: { id: firma }, select: { id: true, name: true } }) : null,
  ]);
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">Şikayet Yaz</h1>
      <p className="mt-1 text-slate-500">Yaşadığın sorunu anlat, firma cevap versin.</p>
      {!canInteract(user) ? (
        <div className="card mt-6 p-6 text-sm">
          Şikayet yazabilmek için önce e-posta adresinizi doğrulamalısınız. <Link href="/dogrula-bekleniyor" className="font-semibold text-brand-700">Doğrulama sayfasına git →</Link>
        </div>
      ) : (
        <div className="mt-6"><ComplaintForm categories={categories} initialCompany={company} uploadsEnabled={uploadsEnabled()} siteKey={turnstileSiteKey()} defaultAnonymous={!!user.anonymousDefault} maxPhotos={photoLimit(isVerified(user.verifiedUntil))} /></div>
      )}
    </div>
  );
}
