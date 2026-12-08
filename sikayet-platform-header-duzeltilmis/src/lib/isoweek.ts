// ISO 8601 haftaları, Türkiye saatine (UTC+3, yaz saati yok) göre. Hafta Pazartesi 00:00 TR'de başlar.
const TR_OFFSET = 3 * 3600000;
const DAY = 86400000;
export type IsoWeek = { year: number; week: number };

/** Bir anın (UTC) Türkiye saatine göre ISO haftası */
export function isoWeekOf(d: Date): IsoWeek {
  const t = new Date(d.getTime() + TR_OFFSET);
  const day = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  const dow = (new Date(day).getUTCDay() + 6) % 7; // Pzt = 0
  const thu = new Date(day + (3 - dow) * DAY);
  const year = thu.getUTCFullYear();
  const week = 1 + Math.floor((thu.getTime() - Date.UTC(year, 0, 1)) / DAY / 7);
  return { year, week };
}
export function weeksInYear(year: number): number { return isoWeekOf(new Date(Date.UTC(year, 11, 28, 12) - TR_OFFSET)).week; }
/** Haftanın başlangıcı ve bitişi (UTC anları; bitiş hariç) */
export function weekRange({ year, week }: IsoWeek): { start: Date; end: Date } {
  const jan4 = Date.UTC(year, 0, 4);
  const mon1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY;
  const startLocal = mon1 + (week - 1) * 7 * DAY;
  return { start: new Date(startLocal - TR_OFFSET), end: new Date(startLocal + 7 * DAY - TR_OFFSET) };
}
export const weekSlug = (w: IsoWeek) => `${w.year}-${String(w.week).padStart(2, "0")}`;
/** "2026-49" → hafta; geçersizse null */
export function parseWeekSlug(s: string): IsoWeek | null {
  const m = /^(\d{4})-(\d{1,2})$/.exec(s);
  if (!m) return null;
  const year = Number(m[1]), week = Number(m[2]);
  if (year < 2020 || year > 2100 || week < 1 || week > weeksInYear(year)) return null;
  return { year, week };
}
export function compareWeeks(a: IsoWeek, b: IsoWeek) { return a.year - b.year || a.week - b.week; }
export function addWeeks(w: IsoWeek, n: number): IsoWeek { return isoWeekOf(new Date(weekRange(w).start.getTime() + n * 7 * DAY + DAY)); }

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
/** "30 Kasım – 6 Aralık 2026" */
export function weekLabel(w: IsoWeek): string {
  const { start, end } = weekRange(w);
  const a = new Date(start.getTime() + TR_OFFSET), b = new Date(end.getTime() + TR_OFFSET - DAY);
  const sameMonth = a.getUTCMonth() === b.getUTCMonth(), sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const left = sameMonth ? `${a.getUTCDate()}` : `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]}${sameYear ? "" : ` ${a.getUTCFullYear()}`}`;
  return `${left} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}
/** TR yerel gün ("YYYY-MM-DD") → ISO hafta */
export function weekOfLocalDay(day: string): IsoWeek { return isoWeekOf(new Date(Date.parse(`${day}T12:00:00Z`) - TR_OFFSET)); }
