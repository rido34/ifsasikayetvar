// Ücretli firma paketleri (Standart / Profesyonel / Kurumsal): saf kurallar. DB'ye bağlı değildir (birim testlenir).
// Üyelik ücretsizdir; ücretsiz paket ve ücretsiz deneme YOKTUR. Mavi tik (üye, 99 TL) ayrı üründür.
import { isVerified, parsePriceTl, validShopierUrl } from "./verified";

export const TIERS = ["STANDART", "PROFESYONEL", "KURUMSAL"] as const;
export type Tier = (typeof TIERS)[number];
export type Period = "MONTHLY" | "YEARLY";
export const PERIOD_DAYS: Record<Period, number> = { MONTHLY: 30, YEARLY: 365 };
export const YEARLY_MONTHS = 10; // yıllık = 10 × aylık ("2 ay bedava")
export const DEFAULT_MONTHLY_TL: Record<Tier, number> = { STANDART: 299, PROFESYONEL: 499, KURUMSAL: 1499 };
export const DEFAULT_NAME: Record<Tier, string> = { STANDART: "Standart", PROFESYONEL: "Profesyonel", KURUMSAL: "Kurumsal" };
export const POPULAR_TIER: Tier = "PROFESYONEL";
export const TIER_ICON: Record<Tier, string> = { STANDART: "🛡️", PROFESYONEL: "🚀", KURUMSAL: "🏛️" };
export const TIER_SLUG: Record<Tier, string> = { STANDART: "standart", PROFESYONEL: "profesyonel", KURUMSAL: "kurumsal" };

export const parseTier = (v: unknown): Tier | null => {
  const s = String(v ?? "").trim().toUpperCase().replace(/İ/g, "I");
  return (TIERS as readonly string[]).includes(s) ? (s as Tier) : null;
};
export const parsePeriod = (v: unknown): Period | null => {
  const s = String(v ?? "").trim().toUpperCase();
  if (s === "MONTHLY" || s === "AYLIK") return "MONTHLY";
  if (s === "YEARLY" || s === "YILLIK") return "YEARLY";
  return null;
};
export const tierRank = (t: Tier | null): number => (t ? TIERS.indexOf(t) + 1 : 0);

type D = Date | null | undefined;
/** Firmanın şu an geçerli paketi. premiumUntil geçmişteyse null. planTier NULL + aktif süre = eski "Premium firma" = PROFESYONEL. */
export function activeTier(c: { premiumUntil: D; planTier?: string | null }, now: number = Date.now()): Tier | null {
  if (!isVerified(c.premiumUntil ?? null, now)) return null;
  return parseTier(c.planTier) ?? "PROFESYONEL";
}
export const hasTier = (c: { premiumUntil: D; planTier?: string | null }, min: Tier, now: number = Date.now()): boolean => tierRank(activeTier(c, now)) >= tierRank(min);

// ---- Ayarlar (Setting tablosu; yönetimden dağıtım gerekmeden düzenlenir) ----
export type PlanField = "name" | "priceM" | "priceY" | "urlM" | "urlY";
export const planKey = (t: Tier, f: PlanField) => `plan_${t}_${f}`;
export const LEGACY_PRICE_KEY = "firmPremiumPrice";
export const LEGACY_URL_KEY = "firmShopierUrl";
export const ALL_SETTING_KEYS: string[] = [LEGACY_PRICE_KEY, LEGACY_URL_KEY, ...TIERS.flatMap((t) => (["name", "priceM", "priceY", "urlM", "urlY"] as PlanField[]).map((f) => planKey(t, f)))];

export type PlanConf = { tier: Tier; name: string; priceMonthly: number; priceYearly: number; urlMonthly: string | null; urlYearly: string | null; popular: boolean };

export function cleanPlanName(raw: string): string | null {
  const s = raw.trim().replace(/\s+/g, " ");
  return s.length >= 2 && s.length <= 30 ? s : null;
}

export function resolvePlans(s: Record<string, string | null | undefined>): PlanConf[] {
  return TIERS.map((tier) => {
    const legacy = tier === "PROFESYONEL"; // eski tek "Premium firma" ayarları Profesyonel aylık olarak okunur
    const name = cleanPlanName(s[planKey(tier, "name")] ?? "") ?? DEFAULT_NAME[tier];
    const m = parsePriceTl(s[planKey(tier, "priceM")] ?? "") ?? (legacy ? parsePriceTl(s[LEGACY_PRICE_KEY] ?? "") : null) ?? DEFAULT_MONTHLY_TL[tier];
    const y = parsePriceTl(s[planKey(tier, "priceY")] ?? "") ?? m * YEARLY_MONTHS;
    const um = validShopierUrl(s[planKey(tier, "urlM")] ?? "") ?? (legacy ? validShopierUrl(s[LEGACY_URL_KEY] ?? "") : null);
    const uy = validShopierUrl(s[planKey(tier, "urlY")] ?? "");
    return { tier, name, priceMonthly: m, priceYearly: y, urlMonthly: um, urlYearly: uy, popular: tier === POPULAR_TIER };
  });
}
export const priceOf = (p: PlanConf, period: Period) => (period === "YEARLY" ? p.priceYearly : p.priceMonthly);
export const urlOf = (p: PlanConf, period: Period) => (period === "YEARLY" ? p.urlYearly : p.urlMonthly);
export const fmtTl = (n: number) => `${new Intl.NumberFormat("tr-TR").format(n)} TL`;
/** Yıllık ödemede aylığa göre tasarruf (TL) */
export const yearlySaving = (p: PlanConf) => Math.max(0, p.priceMonthly * 12 - p.priceYearly);

// ---- Özellikler: yalnızca gerçekten çalışanlar "live"; çalışmayanlar açıkça "soon" (yakında) ----
export type Perk = { text: string; hint?: string; soon?: boolean };
export const TIER_PERKS: Record<Tier, Perk[]> = {
  STANDART: [
    { text: "Doğrulanmış firma rozeti", hint: "Firma sayfanızda ve şikayet sayfalarında firma adınızın yanında." },
    { text: "Logo ve kapak fotoğrafı", hint: "Firma sayfanızın üstünde geniş kapak görseli ve logonuz." },
    { text: "Yeni şikayet bildirimi anında", hint: "Panelde anında; e-posta gönderimi açıkken e-postayla da." },
    { text: "Aylık özet", hint: "Her ayın başında bir önceki ayın şikayet ve cevap özeti." },
  ],
  PROFESYONEL: [
    { text: "Standart paketteki her şey" },
    { text: "Vurgulu firma sayfası ve resmi cevaplar", hint: "Cevaplarınız mor çerçeveli “Resmi firma cevabı” olarak öne çıkar." },
    { text: "Firma listelerinde ve aramada üst sıra", hint: "“Öne çıkan” etiketiyle gösterilir; karne ve puanları etkilemez." },
    { text: "Firma karnesi ayrıntıları ve gelişmiş istatistikler", hint: "8 haftalık grafik, kategori dağılımı, bekleyen şikayetler." },
    { text: "Cevap şablonları", hint: "20 şablona kadar." },
    { text: "Öncelikli destek" },
  ],
  KURUMSAL: [
    { text: "Profesyonel paketteki her şey" },
    { text: "Ana sayfada “Güvenilir firmalar” vitrini", hint: "Ücretli vitrin olarak belirtilir." },
    { text: "En yüksek öncelikli destek", hint: "Mesajlarınız yönetim panelinde en üstte." },
    { text: "Şikayetleri Excel/CSV olarak dışa aktarma" },
    { text: "Rakip karşılaştırması", hint: "Karnenizi sitedeki diğer firmaların ortalamasıyla kıyaslayın." },
    { text: "Birden fazla yetkili kullanıcı", soon: true },
  ],
};

// ---- Süre / hatırlatma ----
export const RENEW_REMIND_DAYS = 3;
export function daysLeft(until: D, now: number = Date.now()): number | null {
  if (!until) return null;
  return Math.ceil((until.getTime() - now) / 86400000);
}
/** Bitişe ≤ 3 gün kaldıysa panelde yenileme uyarısı */
export function renewalDue(until: D, now: number = Date.now()): boolean {
  const d = daysLeft(until, now);
  return d != null && d > 0 && d <= RENEW_REMIND_DAYS;
}
