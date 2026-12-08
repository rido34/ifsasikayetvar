// Ücretli "Doğrulanmış üye" (mavi tik) kuralları. Saf işlevler: sunucu ve testlerde ortak.
export const DEFAULT_PRICE_TL = 99; // yönetimden değiştirilebilir (Setting "blueTickPrice"); ayar yoksa bu gösterilir
export const BLUETICK_DAYS = 30;
export const BLUETICK_REMIND_DAYS = 3;
export const FEATURE_DAYS = 3; // öne çıkarma süresi
export const REMINDERS_PER_MONTH = 3; // firma hatırlatması kotası (üye başına, takvim ayı)
export const REMINDER_GAP_HOURS = 24; // aynı şikayet için iki hatırlatma arası (çift tıklama koruması)
const DAY = 86400000;

type D = Date | string | number | null | undefined;
const ms = (d: D): number | null => {
  if (d == null || d === "") return null;
  const t = d instanceof Date ? d.getTime() : typeof d === "number" ? d : Date.parse(String(d));
  return Number.isFinite(t) ? t : null;
};

/** Okunurken kontrol: bitiş anı şimdiden büyükse mavi tik aktiftir (süre dolunca kendiliğinden kapanır; cron gerekmez). */
export function isVerified(until: D, now: number = Date.now()): boolean {
  const t = ms(until);
  return t != null && t > now;
}

/** Onayda yeni bitiş: aktifse mevcut bitişe, değilse şimdiye +days eklenir (uzatma). */
export function extendVerified(current: D, days: number = BLUETICK_DAYS, now: number = Date.now()): Date {
  const t = ms(current);
  return new Date((t != null && t > now ? t : now) + days * DAY);
}

/** "Bitmesine ~3 gün kaldı" bildirimi gerekli mi? Aynı bitiş değeri için yalnızca bir kez. */
export function shouldRemindExpiry(until: D, noticeFor: D, now: number = Date.now()): boolean {
  const t = ms(until);
  if (t == null || t <= now || t - now > BLUETICK_REMIND_DAYS * DAY) return false;
  return ms(noticeFor) !== t;
}

/** Sipariş numarası: boşluk/özel karakter atılır, büyük harfe çevrilir. Geçersizse null. */
export function normalizeOrderNo(raw: string): string | null {
  const s = raw.trim().replace(/[\s#]+/g, "").toUpperCase();
  return /^[A-Z0-9][A-Z0-9\-_/.]{3,39}$/.test(s) ? s : null;
}

/** Yalnızca https ve shopier.com (alt alan adları dahil) kabul edilir: yönetici yanlışlıkla başka bir bağlantı koyamasın. */
export function validShopierUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return null;
    const h = u.hostname.toLowerCase();
    if (h !== "shopier.com" && !h.endsWith(".shopier.com")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Yönetimden girilen fiyat (tam sayı TL, 1–100000). Geçersizse null. */
export function parsePriceTl(raw: string): number | null {
  const s = raw.trim().replace(/\s*(tl|₺)\s*$/i, "");
  if (!/^\d{1,6}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 100000 ? n : null;
}

/** İçinde bulunulan takvim ayının başlangıcı (Europe/Istanbul, UTC+3 sabit). "Ayda 1 / ayda 3" kotaları ayın 1'inde sıfırlanır. */
export function monthStartTR(now: number = Date.now()): Date {
  const t = new Date(now + 3 * 3600000);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) - 3 * 3600000);
}
/** Bir sonraki ayın başlangıcı (kota yenilenme tarihi). */
export function nextMonthStartTR(now: number = Date.now()): Date {
  const t = new Date(now + 3 * 3600000);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) - 3 * 3600000);
}
/** Bu ay öne çıkarma hakkı duruyor mu? (son öne çıkarma bu ayın başından önceyse evet) */
export function canFeatureThisMonth(lastFeaturedAt: D, now: number = Date.now()): boolean {
  const t = ms(lastFeaturedAt);
  return t == null || t < monthStartTR(now).getTime();
}
export function remindersLeft(usedThisMonth: number): number {
  return Math.max(0, REMINDERS_PER_MONTH - usedThisMonth);
}

// Avatar halkası renkleri (yalnızca bu ön tanımlılar kabul edilir; serbest renk/CSS kabul edilmez).
export const RING_COLORS: Record<string, { label: string; hex: string }> = {
  mavi: { label: "Mavi", hex: "#1d9bf0" },
  yesil: { label: "Yeşil", hex: "#10b981" },
  altin: { label: "Altın", hex: "#f59e0b" },
  gul: { label: "Gül", hex: "#f43f5e" },
  mor: { label: "Mor", hex: "#8b5cf6" },
  turuncu: { label: "Turuncu", hex: "#f97316" },
};
export const isRingColor = (v: unknown): v is string => typeof v === "string" && Object.prototype.hasOwnProperty.call(RING_COLORS, v);
