import { db } from "@/lib/db";
import { ALL_SETTING_KEYS, resolvePlans, type PlanConf } from "@/lib/plans";

/** Paket adı/fiyat/Shopier bağlantıları: Setting tablosundan okunur (dağıtım gerekmez). */
export async function loadPlans(): Promise<PlanConf[]> {
  const rows = await db.setting.findMany({ where: { key: { in: ALL_SETTING_KEYS } } });
  const s: Record<string, string> = {};
  for (const r of rows) s[r.key] = r.value;
  return resolvePlans(s);
}
