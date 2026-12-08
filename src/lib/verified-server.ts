import { db } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { BLUETICK_REMIND_DAYS, DEFAULT_PRICE_TL, isVerified, parsePriceTl, shouldRemindExpiry } from "@/lib/verified";
import type { BadgeStats } from "@/lib/badges";

const fmt = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(d);

/** Aynı bitiş değeri için yalnızca BİR kez "bitmesine ~3 gün kaldı" bildirimi (updateMany koşulu eşzamanlı çağrıyı eler). Hata asla sayfayı bozmaz. */
export async function remindIfExpiring(u: { id: string; verifiedUntil: Date | null; verifiedNoticeFor: Date | null }): Promise<boolean> {
  try {
    if (!u.verifiedUntil || !shouldRemindExpiry(u.verifiedUntil, u.verifiedNoticeFor)) return false;
    const r = await db.user.updateMany({
      where: { id: u.id, OR: [{ verifiedNoticeFor: null }, { verifiedNoticeFor: { not: u.verifiedUntil } }] },
      data: { verifiedNoticeFor: u.verifiedUntil },
    });
    if (r.count !== 1) return false;
    await notifyUser(u.id, {
      type: "BLUETICK_EXPIRING",
      title: "Mavi tikin bitmek üzere",
      body: `Doğrulanmış üye (mavi tik) süren ${fmt(u.verifiedUntil)} tarihinde bitiyor (yaklaşık ${BLUETICK_REMIND_DAYS} gün kaldı). Abonelik otomatik yenilenmez; devam etmek için yeniden ödeme gerekir.`,
      link: "/mavi-tik",
    });
    return true;
  } catch (e) {
    console.error("[mavitik] hatırlatma hatası", e);
    return false;
  }
}

/** Yönetim ekranı açılınca: süresi 3 gün içinde bitenlere (henüz bildirilmemiş) toplu hatırlatma. */
export async function sweepExpiring(): Promise<number> {
  const now = new Date();
  const list = await db.user.findMany({
    where: { verifiedUntil: { gt: now, lte: new Date(now.getTime() + BLUETICK_REMIND_DAYS * 86400000) } },
    select: { id: true, verifiedUntil: true, verifiedNoticeFor: true },
    take: 200,
  });
  let n = 0;
  for (const u of list) if (await remindIfExpiring(u)) n++;
  return n;
}

export async function getSetting(key: string): Promise<string | null> {
  const r = await db.setting.findUnique({ where: { key } });
  return r?.value ?? null;
}
export async function setSetting(key: string, value: string | null) {
  if (value == null || value === "") await db.setting.deleteMany({ where: { key } });
  else await db.setting.upsert({ where: { key }, create: { key, value }, update: { value, updatedAt: new Date() } });
}
export const SHOPIER_KEY = "shopierUrl";

export const PRICE_KEY = "blueTickPrice";
/** Gösterilecek aylık fiyat (TL): yönetimden ayarlanan, yoksa varsayılan 99. */
export async function getPriceTl(): Promise<number> {
  const raw = await getSetting(PRICE_KEY);
  return (raw ? parsePriceTl(raw) : null) ?? DEFAULT_PRICE_TL;
}

/** Rozet istatistikleri (yalnızca anonim OLMAYAN, yayında içerik). */
export async function badgeStats(userId: string, createdAt: Date, verifiedUntil: Date | null): Promise<BadgeStats> {
  const pub = [{ anonymous: null }, { anonymous: false }];
  const [complaints, resolved, comments, meToo] = await Promise.all([
    db.complaint.count({ where: { userId, status: "APPROVED", OR: pub } }),
    db.complaint.count({ where: { userId, status: "APPROVED", resolved: true, OR: pub } }),
    db.comment.count({ where: { userId, status: "APPROVED", OR: pub } }),
    db.complaint.aggregate({ where: { userId, status: "APPROVED", OR: pub }, _sum: { meTooCount: true } }).then((r) => r._sum.meTooCount ?? 0),
  ]);
  return { verified: isVerified(verifiedUntil), complaints, resolved, comments, meToo, memberDays: Math.floor((Date.now() - createdAt.getTime()) / 86400000) };
}
