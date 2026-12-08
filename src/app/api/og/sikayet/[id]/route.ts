import { db } from "@/lib/db";
import { cachedPng, renderCard } from "@/lib/og/image";
import { complaintShareStatus } from "@/lib/share";

// Şikayete özel paylaşım görseli (1200x630 PNG). Yalnızca yayındaki şikayetler; şikayetçi adı/anonim bilgi içermez.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.replace(/\.png$/, "");
  const c = await db.complaint.findUnique({
    where: { id },
    select: { status: true, title: true, resolved: true, meTooCount: true, updatedAt: true, company: { select: { name: true } }, category: { select: { name: true } }, replies: { where: { isCompany: true }, select: { id: true }, take: 1 } },
  });
  if (!c || c.status !== "APPROVED") return new Response("Bulunamadı", { status: 404 });
  const st = complaintShareStatus(c.resolved, c.replies.length > 0);
  const extra = [`Durum: ${st.label}${c.category ? ` · ${c.category.name}` : ""}${c.meTooCount ? ` · ${c.meTooCount} kişi “Bana da oldu” dedi` : ""}`];
  return cachedPng(`sikayet-${id}-${c.updatedAt.getTime()}-${st.key}-${c.meTooCount}`, () => renderCard({ kicker: `${c.company.name} şikayeti`, title: c.title, lines: extra, pill: st.pill }));
}
