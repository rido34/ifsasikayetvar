import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { turnstileSiteKey } from "@/lib/turnstile";
import { formatDate } from "@/lib/util";
import { KIND_ICON, KIND_LABEL, STATUS_LABEL_SCAM, STATUS_PILL, maskScam } from "@/lib/scam";
import { ScamObjectionForm } from "@/components/forms/ScamForms";

export const dynamic = "force-dynamic";
// Tekil kayıt sayfaları arama motorlarına kapalıdır (kişi/şirket adı içermez; yine de ihtiyatlı davranılır).
export const metadata = { title: "Dikkat listesi kaydı", robots: { index: false, follow: true } };

export default async function ScamEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await db.scamEntry.findUnique({ where: { id }, include: { reports: { where: { status: "APPROVED" }, select: { complaintIds: true } } } });
  if (!e || !["REVIEW", "APPROVED"].includes(e.status)) notFound();
  const ids = [...new Set(e.reports.flatMap((r) => r.complaintIds.split(",")).filter(Boolean))];
  const complaints = ids.length ? await db.complaint.findMany({ where: { id: { in: ids }, status: "APPROVED" }, select: { id: true, title: true, approvedAt: true, company: { select: { name: true } } }, orderBy: { approvedAt: "desc" }, take: 30 }) : [];
  const kind = e.kind as keyof typeof KIND_LABEL;
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <Link href="/dikkat" className="text-sm text-slate-500">← Dikkat listesi</Link>
      <section className="card p-5" data-testid="scam-entry">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-rose-50 text-2xl" aria-hidden>{KIND_ICON[kind]}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-500">{KIND_LABEL[kind]}</div>
            <h1 className="break-all font-mono text-xl font-extrabold">{maskScam(e.kind, e.value)}</h1>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STATUS_PILL[e.status]}`} data-testid="scam-status">{STATUS_LABEL_SCAM[e.status]}</span>
        </div>
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-900">Kullanıcı bildirimlerine göre bu {KIND_LABEL[kind].toLowerCase()} dolandırıcılık şikayetleriyle ilişkilendirildi. <b>{e.reportCount}</b> onaylı bildirim · ilk yayın {e.approvedAt ? formatDate(e.approvedAt) : "-"}.</p>
        {e.status === "REVIEW" && <p className="mt-2 text-xs text-amber-700">Bu kayıt hakkında inceleme / itiraz süreci devam ediyor.</p>}
        <p className="mt-2 text-xs text-slate-500">Tam değeri görmek için Dikkat listesinde numarayı/IBAN’ı birebir arayın.</p>
      </section>

      <section>
        <h2 className="mb-2 font-bold">İlgili şikayetler ({complaints.length})</h2>
        <div className="card divide-y divide-slate-100">
          {complaints.map((c) => <Link key={c.id} href={`/sikayet/${c.id}`} className="block p-3 text-sm hover:bg-slate-50"><b>{c.title}</b><span className="block text-xs text-slate-500">{c.company.name}</span></Link>)}
          {!complaints.length && <p className="p-4 text-sm text-slate-500">Bağlı şikayetler yayından kaldırılmış.</p>}
        </div>
      </section>

      <details className="card p-5" id="itiraz">
        <summary className="cursor-pointer font-bold">Bu kayıt size mi ait? İtiraz / kaldırma talebi</summary>
        <p className="mb-3 mt-2 text-sm text-slate-600">Kaydın hatalı olduğunu düşünüyorsanız açıklamanızı gönderin. İtiraz gelince kayıt inceleme süresince “İnceleniyor” olarak gösterilir; yönetici gerekirse kaydı yayından kaldırır.</p>
        <ScamObjectionForm entryId={e.id} siteKey={turnstileSiteKey()} />
      </details>
      <p className="text-xs text-slate-500">Bu sayfa kullanıcı bildirimlerine dayanır; İfşa Şikayetvar’ın kesin bir tespiti veya hukuki bir yargısı değildir.</p>
    </div>
  );
}
