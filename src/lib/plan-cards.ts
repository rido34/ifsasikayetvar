import { TIER_ICON, TIER_PERKS, TIER_SLUG, type PlanConf } from "@/lib/plans";
import type { PlanCard } from "@/components/PlanCards";

const BLURB: Record<string, string> = { STANDART: "Başlamak için gereken her şey", PROFESYONEL: "Görünür olun, hızlı cevap verin", KURUMSAL: "Büyük markalar için tam paket" };
export const toCards = (plans: PlanConf[]): PlanCard[] =>
  plans.map((p) => ({ tier: p.tier, slug: TIER_SLUG[p.tier], icon: TIER_ICON[p.tier], name: p.name, priceM: p.priceMonthly, priceY: p.priceYearly, hasM: !!p.urlMonthly, hasY: !!p.urlYearly, popular: p.popular, perks: TIER_PERKS[p.tier], blurb: BLURB[p.tier] }));

