// "Dikkat" listesi: kullanıcı bildirimlerine dayanan şüpheli telefon / IBAN / web sitesi / sosyal medya kayıtları.
// Saf işlevler (sunucu + test). Değerler aramada birebir eşleşsin diye NORMALİZE edilerek saklanır; herkese açık yerde maskelenir.
export const SCAM_KINDS = ["PHONE", "IBAN", "WEBSITE", "SOCIAL"] as const;
export type ScamKind = (typeof SCAM_KINDS)[number];
export const isScamKind = (v: unknown): v is ScamKind => typeof v === "string" && (SCAM_KINDS as readonly string[]).includes(v);

export const KIND_LABEL: Record<ScamKind, string> = { PHONE: "Telefon numarası", IBAN: "IBAN", WEBSITE: "Web sitesi", SOCIAL: "Sosyal medya hesabı / sayfa" };
export const KIND_ICON: Record<ScamKind, string> = { PHONE: "📞", IBAN: "🏦", WEBSITE: "🌐", SOCIAL: "📱" };

// Herkese açık durumlar: REVIEW = "İnceleniyor", APPROVED = "Onaylı uyarı". PENDING / HIDDEN / REJECTED herkese kapalı.
export const PUBLIC_STATUSES = ["REVIEW", "APPROVED"] as const;
export const STATUS_LABEL_SCAM: Record<string, string> = { REVIEW: "İnceleniyor", APPROVED: "Onaylı uyarı", PENDING: "Onay bekliyor", HIDDEN: "Gizlendi", REJECTED: "Reddedildi" };

/** Telefon: +90XXXXXXXXXX (Türkiye, 10 hane), 444XXXX (7 hane) veya +<ülke kodu><numara> (8–15 hane). */
export function normalizePhone(raw: string): string | null {
  const s = raw.trim();
  if (/[a-zçğıöşü]/i.test(s)) return null;
  let d = s.replace(/\D/g, "");
  if (/^444\d{4}$/.test(d)) return d;
  const intl = s.startsWith("+") || s.startsWith("00");
  if (d.startsWith("00")) d = d.slice(2);
  if (intl && !d.startsWith("90")) return /^\d{8,15}$/.test(d) ? `+${d}` : null;
  if (d.startsWith("90") && d.length === 12) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  return /^[2-58]\d{9}$/.test(d) ? `+90${d}` : null;
}

/** IBAN: boşluksuz büyük harf; mod-97 kontrolü; TR ise 26 karakter. */
export function normalizeIban(raw: string): string | null {
  const s = raw.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return null;
  if (s.startsWith("TR") && s.length !== 26) return null;
  const re = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0;
  for (const ch of re) m = (m * 10 + Number(ch)) % 97;
  return m === 1 ? s : null;
}

const SOCIAL_HOSTS: Record<string, string> = {
  "instagram.com": "instagram", "facebook.com": "facebook", "fb.com": "facebook", "m.facebook.com": "facebook", "tiktok.com": "tiktok",
  "x.com": "x", "twitter.com": "x", "t.me": "telegram", "telegram.me": "telegram", "youtube.com": "youtube", "linkedin.com": "linkedin",
  "threads.net": "threads", "wa.me": "whatsapp",
};
export const SOCIAL_PLATFORMS = ["instagram", "facebook", "tiktok", "x", "telegram", "youtube", "linkedin", "threads", "whatsapp", "diger"] as const;

function parseUrl(raw: string): URL | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u;
  } catch {
    return null;
  }
}
const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.)/, "");

/** Sosyal hesap: "platform:kullanıcıadı" (küçük harf). Girdi bağlantı veya @kullanıcıadı (platform ayrıca verilir). */
export function normalizeSocial(raw: string, platform?: string): string | null {
  const s = raw.trim();
  const u = /[./]/.test(s) && !s.startsWith("@") ? parseUrl(s) : null;
  if (u) {
    const p = SOCIAL_HOSTS[host(u)];
    if (!p) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    let h = parts[0] === "profile.php" ? `id${u.searchParams.get("id") || ""}` : parts[0] === "pages" && parts[1] ? parts[1] : parts[0] || "";
    h = decodeURIComponent(h).replace(/^@/, "").toLowerCase();
    return /^[a-z0-9._-]{2,60}$/.test(h) && h !== "id" ? `${p}:${h}` : null;
  }
  const h = s.replace(/^@/, "").toLowerCase();
  const p = (platform || "").toLowerCase();
  if (!/^[a-z0-9._-]{2,60}$/.test(h) || !(SOCIAL_PLATFORMS as readonly string[]).includes(p)) return null;
  return `${p}:${h}`;
}

/** Web sitesi: alan adı (küçük harf, www. olmadan). Sosyal ağ alan adları reddedilir (SOCIAL kullanılmalı). */
export function normalizeWebsite(raw: string): string | null {
  const u = parseUrl(raw);
  if (!u) return null;
  const h = host(u);
  if (SOCIAL_HOSTS[h] || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) && !/^xn--/.test(h)) return null;
  return h;
}

export function normalizeScam(kind: ScamKind, raw: string, platform?: string): string | null {
  if (kind === "PHONE") return normalizePhone(raw);
  if (kind === "IBAN") return normalizeIban(raw);
  if (kind === "WEBSITE") return normalizeWebsite(raw);
  return normalizeSocial(raw, platform);
}

/** Arama kutusu: türü kendisi tahmin eder. "@ad" → tüm platformlarda kullanıcı adı. */
export function classifyQuery(raw: string): { kind: ScamKind; value: string } | { kind: "HANDLE"; value: string } | null {
  const s = raw.trim();
  if (!s) return null;
  const iban = normalizeIban(s);
  if (iban) return { kind: "IBAN", value: iban };
  if (/^@[a-z0-9._-]{2,60}$/i.test(s)) return { kind: "HANDLE", value: s.slice(1).toLowerCase() };
  const social = normalizeSocial(s);
  if (social) return { kind: "SOCIAL", value: social };
  const phone = normalizePhone(s);
  if (phone) return { kind: "PHONE", value: phone };
  const web = normalizeWebsite(s);
  if (web) return { kind: "WEBSITE", value: web };
  return null;
}

/** Herkese açık gösterim: telefon ve IBAN kısmen maskeli; site/sosyal hesap zaten herkese açık adreslerdir. */
export function maskScam(kind: string, value: string): string {
  if (kind === "PHONE") {
    if (value.startsWith("+90")) { const n = value.slice(3); return `+90 ${n.slice(0, 3)} *** ** ${n.slice(8)}`; }
    if (/^444\d{4}$/.test(value)) return `444 ** ${value.slice(5)}`;
    return `${value.slice(0, 4)}****${value.slice(-2)}`;
  }
  if (kind === "IBAN") return `${value.slice(0, 4)} **** **** **** **** ${value.slice(-4)}`;
  return displayScam(kind, value);
}

/** Tam gösterim (yalnızca birebir aramada veya yönetimde). */
export function displayScam(kind: string, value: string): string {
  if (kind === "PHONE" && value.startsWith("+90")) { const n = value.slice(3); return `+90 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8)}`; }
  if (kind === "IBAN") return value.replace(/(.{4})/g, "$1 ").trim();
  if (kind === "SOCIAL") { const [p, h] = value.split(":"); return `${p === "diger" ? "" : p + ": "}@${h}`; }
  return value;
}

/** Şikayet bağlantılarından/kimliklerinden şikayet kimliklerini çıkarır (en çok 3, tekrarsız). */
export function parseComplaintRefs(raw: string): string[] {
  const out: string[] = [];
  for (const part of raw.split(/[\s,]+/).filter(Boolean)) {
    const m = /\/sikayet\/([a-z0-9_-]{6,40})/i.exec(part) || /^([a-z0-9_-]{6,40})$/i.exec(part);
    if (m && !out.includes(m[1])) out.push(m[1]);
  }
  return out.slice(0, 3);
}

export const STATUS_PILL: Record<string, string> = { APPROVED: "bg-rose-100 text-rose-800 ring-rose-200", REVIEW: "bg-amber-100 text-amber-800 ring-amber-200" };
