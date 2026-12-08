// Düz metin temizleyici (duyurular vb.): HTML etiketleri ve kontrol karakterleri atılır, satır sonları korunur.
export function sanitizePlain(s: string, max: number): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max)
    .trim();
}

export const ANNOUNCE_TITLE_MAX = 120;
export const ANNOUNCE_BODY_MAX = 3000;
export const AUDIENCES = { ALL: "Tüm üyeler", MEMBERS: "Yalnızca bireysel üyeler", COMPANIES: "Yalnızca firma hesapları" } as const;
export type Audience = keyof typeof AUDIENCES;
export const isAudience = (a: string): a is Audience => a in AUDIENCES;
