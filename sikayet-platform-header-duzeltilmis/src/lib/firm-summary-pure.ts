import { monthStartTR } from "./verified";

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** Önceki takvim ayı (TR saati): başlangıç, bitiş ve "2026-11" anahtarı */
export function previousMonthTR(now: number = Date.now()): { start: Date; end: Date; key: string; label: string } {
  const end = monthStartTR(now);
  const start = monthStartTR(end.getTime() - 3600000);
  const t = new Date(start.getTime() + 3 * 3600000);
  const y = t.getUTCFullYear(), m = t.getUTCMonth();
  return { start, end, key: `${y}-${String(m + 1).padStart(2, "0")}`, label: `${MONTHS[m]} ${y}` };
}

