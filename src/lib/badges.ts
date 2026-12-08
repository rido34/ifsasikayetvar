// Profil vitrini rozetleri: yalnızca GERÇEK verilerden hesaplanır. Anonim paylaşımlar HİÇBİR rozete sayılmaz (anonimlik sızmasın).
export type BadgeStats = { verified: boolean; complaints: number; resolved: number; comments: number; meToo: number; memberDays: number };

export const BADGES: { id: string; icon: string; label: string; hint: string; earned: (s: BadgeStats) => boolean }[] = [
  { id: "ilk", icon: "✍️", label: "İlk şikayet", hint: "En az 1 yayınlanmış şikayet", earned: (s) => s.complaints >= 1 },
  { id: "bes", icon: "📣", label: "5 şikayet", hint: "5 yayınlanmış şikayet", earned: (s) => s.complaints >= 5 },
  { id: "cozum", icon: "✅", label: "Çözüm getirdi", hint: "En az 1 şikayeti çözüldü", earned: (s) => s.resolved >= 1 },
  { id: "yorumcu", icon: "💬", label: "Aktif yorumcu", hint: "10 yayınlanmış yorum", earned: (s) => s.comments >= 10 },
  { id: "ses", icon: "🙋", label: "Ses getirdi", hint: "Şikayetlerine toplam 10 “Bana da oldu”", earned: (s) => s.meToo >= 10 },
  { id: "kidemli", icon: "🏅", label: "1 yıllık üye", hint: "Üyeliği 1 yılı geçti", earned: (s) => s.memberDays >= 365 },
];

export const SHOWCASE_MAX = 3;

export function earnedBadges(s: BadgeStats) {
  return BADGES.filter((b) => b.earned(s));
}

/** Kayıtlı vitrin listesini (virgüllü kimlikler) doğrular: yalnızca kazanılmış rozetler, tekrarsız, en çok 3, sıra korunur. */
export function parseShowcase(csv: string | null | undefined, s: BadgeStats) {
  const ids = (csv || "").split(",").map((x) => x.trim()).filter(Boolean);
  const ok = new Set(earnedBadges(s).map((b) => b.id));
  const out: string[] = [];
  for (const id of ids) if (ok.has(id) && !out.includes(id)) out.push(id);
  return BADGES.filter((b) => out.slice(0, SHOWCASE_MAX).includes(b.id)).sort((a, b) => out.indexOf(a.id) - out.indexOf(b.id));
}
