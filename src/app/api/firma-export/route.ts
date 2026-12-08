import { activeTier, tierRank } from "@/lib/plans";
import { firmComplaintsExport, rateLimitRaw, sessionUserRaw, userCompanyPremium } from "@/lib/rawdb";
import { appUrl } from "@/config/site";

export const dynamic = "force-dynamic";

// Kurumsal paket: firmanın yayındaki şikayetlerini CSV (Excel'de açılır, UTF-8 BOM) olarak indirir.
// Şikayetçi kimliği/e-posta/IP içermez. CSV formül enjeksiyonuna karşı = + - @ ile başlayan hücrelerin başına ' konur.
const cell = (v: string | number | boolean | null) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return new Response("Giriş yapmalısınız.", { status: 401 });
  const co = await userCompanyPremium(user.id);
  if (!co) return new Response("Firma hesabı bulunamadı.", { status: 403 });
  const tier = activeTier({ premiumUntil: co.premiumUntil ? new Date(co.premiumUntil) : null, planTier: co.planTier });
  if (tierRank(tier) < 3) return new Response("Dışa aktarma Kurumsal pakete dahildir.", { status: 403 });
  const limited = await rateLimitRaw("Dışa aktarma", `fexport:u:${user.id}`, 10, 3600);
  if (limited) return new Response(limited, { status: 429 });
  const rows = await firmComplaintsExport(co.companyId);
  const head = ["Şikayet no", "Başlık", "Kategori", "Yayın tarihi (UTC)", "Çözüldü", "Puan (1-5)", "Görüntülenme", "Bana da oldu", "Firma cevabı var", "Bağlantı"];
  const lines = [head.map(cell).join(";")];
  for (const r of rows) lines.push([r.id, r.title, r.category, r.publishedAt, r.resolved ? "Evet" : "Hayır", r.rating, r.views, r.meToo, r.replied ? "Evet" : "Hayır", `${appUrl()}/sikayet/${r.id}`].map(cell).join(";"));
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="sikayetler-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
