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
export const metadata = { title: "Şikâyet Yazma Modu", description: "Yaşadığınız sorunu güvenli ve rahat bir alanda adım adım anlatın. Şikâyetiniz yönetici incelemesinden sonra yayımlanır." };

export default async function WritePage({ searchParams }: { searchParams: Promise<{ firma?: string }> }) {
  const { firma } = await searchParams;
  const user = await currentUser();
  const [categories, company] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    firma ? db.company.findUnique({ where: { id: firma }, select: { id: true, name: true } }) : null,
  ]);
  const guestMode = !user;
  return (
    <main className="relative isolate min-h-[calc(100vh-4rem)] overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50 via-slate-50 to-slate-100 px-3 py-7 sm:px-5 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-28 h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-rose-200/25 blur-3xl" />
      <div className="relative mx-auto max-w-3xl">
        <div className="mb-5 flex items-center justify-between gap-3 text-xs text-slate-500">
          <Link href="/" className="inline-flex items-center gap-2 font-semibold transition hover:text-emerald-700">← Ana sayfaya dön</Link>
          <span className="rounded-full border border-white/80 bg-white/70 px-3 py-1.5 font-medium shadow-sm">İFŞA ŞİKAYETVAR · Güvenli alan</span>
        </div>
        <div className="mb-5 flex justify-end"><Link href="/dilekce" className="rounded-full border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-700 shadow-sm hover:bg-rose-50">Dilekçemi hazırla →</Link></div>
        {user && !canInteract(user) ? (
          <div className="rounded-2xl border border-amber-200 bg-white/90 p-6 text-sm shadow-xl shadow-slate-900/5 sm:p-8">
            <h1 className="text-xl font-extrabold text-slate-900">E-posta doğrulaması gerekiyor</h1>
            <p className="mt-2 text-slate-600">Şikâyet yazabilmek için önce e-posta adresinizi doğrulamalısınız.</p>
            <Link href="/dogrula-bekleniyor" className="mt-4 inline-flex font-semibold text-emerald-700 underline">Doğrulama sayfasına git →</Link>
          </div>
        ) : (
          <>
            <h1 className="mb-4 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Şikâyetini güvenle yaz</h1>
            <ComplaintForm categories={categories} initialCompany={company} uploadsEnabled={uploadsEnabled()} siteKey={turnstileSiteKey()} defaultAnonymous={guestMode || !!user?.anonymousDefault} maxPhotos={photoLimit(isVerified(user?.verifiedUntil))} guestMode={guestMode} />
          </>
        )}
        <p className="mx-auto mt-5 max-w-xl text-center text-xs leading-5 text-slate-400">Güvenliğin ve gizliliğin önemli. Kişisel bilgilerini paylaşma; gönderin önce incelemeden geçer.</p>
      </div>
    </main>
  );
}
