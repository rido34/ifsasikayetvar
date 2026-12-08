import { db } from "@/lib/db";
import { notifyCompanyMembers } from "@/lib/notify";
import { getSetting } from "@/lib/verified-server";
import { parsePriceTl, shouldRemindExpiry } from "@/lib/verified";
import { DEFAULT_FIRM_PRICE_TL, FIRM_REMIND_DAYS } from "@/lib/premium";

export const FIRM_SHOPIER_KEY = "firmShopierUrl";
export const FIRM_PRICE_KEY = "firmPremiumPrice";
export async function getFirmPriceTl(): Promise<number> {
  const raw = await getSetting(FIRM_PRICE_KEY);
  return (raw ? parsePriceTl(raw) : null) ?? DEFAULT_FIRM_PRICE_TL;
}
const fmt = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(d);

/** Aynı bitiş için yalnızca bir kez "premium bitmek üzere" bildirimi (firma üyelerine). Hata sayfayı bozmaz. */
export async function remindFirmIfExpiring(c: { id: string; premiumUntil: Date | null; premiumNoticeFor: Date | null }): Promise<boolean> {
  try {
    if (!c.premiumUntil || !shouldRemindExpiry(c.premiumUntil, c.premiumNoticeFor)) return false;
    const r = await db.company.updateMany({ where: { id: c.id, OR: [{ premiumNoticeFor: null }, { premiumNoticeFor: { not: c.premiumUntil } }] }, data: { premiumNoticeFor: c.premiumUntil } });
    if (r.count !== 1) return false;
    await notifyCompanyMembers(c.id, { type: "FIRM_PREMIUM_EXPIRING", title: "Firma paketiniz bitmek üzere", body: `Firma paketiniz ${fmt(c.premiumUntil)} tarihinde bitiyor (yaklaşık ${FIRM_REMIND_DAYS} gün kaldı). Abonelik otomatik yenilenmez; devam etmek için yeniden ödeme gerekir.`, link: "/paketler" });
    return true;
  } catch (e) {
    console.error("[firmapremium] hatırlatma hatası", e);
    return false;
  }
}
export async function sweepFirmExpiring(): Promise<number> {
  const now = new Date();
  const list = await db.company.findMany({ where: { premiumUntil: { gt: now, lte: new Date(now.getTime() + FIRM_REMIND_DAYS * 86400000) } }, select: { id: true, premiumUntil: true, premiumNoticeFor: true }, take: 200 });
  let n = 0;
  for (const c of list) if (await remindFirmIfExpiring(c)) n++;
  return n;
}
