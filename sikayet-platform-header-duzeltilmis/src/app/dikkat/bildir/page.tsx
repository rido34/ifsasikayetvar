import Link from "next/link";
import { requireUser } from "@/lib/session";
import { canInteract } from "@/lib/access";
import { appUrl } from "@/config/site";
import { ScamReportForm } from "@/components/forms/ScamForms";

export const metadata = { title: "Dikkat Listesine Bildir", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReportScam({ searchParams }: { searchParams: Promise<{ sikayet?: string }> }) {
  const { sikayet } = await searchParams;
  const user = await requireUser("/dikkat/bildir" + (sikayet ? `?sikayet=${encodeURIComponent(sikayet)}` : ""));
  const ref = sikayet && /^[a-z0-9_-]{6,40}$/i.test(sikayet) ? `${appUrl()}/sikayet/${sikayet}` : "";
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <div>
        <Link href="/dikkat" className="text-sm text-slate-500">← Dikkat listesi</Link>
        <h1 className="mt-2 text-2xl font-extrabold">⚠️ Şüpheli numara / IBAN / hesap bildir</h1>
        <p className="mt-1 text-sm text-slate-600">Dolandırıldığın ya da dolandırılmaya çalışıldığın bir telefon numarası, IBAN, web sitesi veya sosyal medya hesabını şikayetinle birlikte bildir. Moderatör onayından sonra listede “kullanıcı bildirimlerine göre” yayınlanır.</p>
      </div>
      <section className="card p-5">
        {canInteract(user) ? <ScamReportForm complaintRef={ref} /> : <p className="text-sm">Bildirim için önce <Link href="/dogrula-bekleniyor" className="font-semibold text-brand-700">e-posta adresini doğrula</Link>.</p>}
      </section>
    </div>
  );
}
