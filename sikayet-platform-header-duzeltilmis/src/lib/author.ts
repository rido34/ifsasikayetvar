import { maskPII } from "./pii";
import { isVerified } from "./verified";

// Yazar görünümü: anonim paylaşımda herkese açık yerlerde ad/fotoğraf/profil bağlantısı YOKTUR ("Anonim Üye").
// Yönetici ekranları bu yardımcıyı kullanmaz (gerçek kullanıcıyı görür).
export const ANON_NAME = "Anonim Üye";
export const AVATAR_STYLES = ["notr", "bay", "bayan"] as const;
export type AvatarStyle = (typeof AVATAR_STYLES)[number];
export const AVATAR_STYLE_LABEL: Record<AvatarStyle, string> = { notr: "Nötr", bay: "Bay", bayan: "Bayan" };
export const BIO_MAX = 500;

export function maskName(n: string) {
  const parts = n.trim().split(/\s+/);
  return parts.map((p, i) => (i === 0 ? p : p[0] + ".")).join(" ");
}

export const isAvatarStyle = (v: unknown): v is AvatarStyle => typeof v === "string" && (AVATAR_STYLES as readonly string[]).includes(v);

export type AuthorUser = { id?: string; role?: string; name: string; avatarKey?: string | null; avatarStyle?: string | null; verifiedUntil?: Date | string | null };
export type PublicAuthor = { anon: boolean; name: string; avatarKey: string | null; style: AvatarStyle; id: string | null; verified: boolean };

export function publicAuthor(u: AuthorUser, anonymous?: boolean | null): PublicAuthor {
  if (anonymous) return { anon: true, name: ANON_NAME, avatarKey: null, style: "notr", id: null, verified: false }; // anonimde ad da tik de YOK
  return { anon: false, name: maskName(u.name), avatarKey: u.avatarKey ?? null, style: isAvatarStyle(u.avatarStyle) ? u.avatarStyle : "notr", id: u.role === "ADMIN" ? null : u.id ?? null, verified: u.role !== "ADMIN" && isVerified(u.verifiedUntil ?? null) };
}

/** "Hakkımda" metni: HTML/kontrol karakterleri atılır, boşluklar toparlanır, kişisel veriler (telefon, e-posta, TC, IBAN…) maskelenir, en çok 500 karakter. Düz metin olarak gösterilir. */
export function sanitizeBio(raw: string): string {
  const t = raw
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/<[^>]*>?/g, "")
    .replace(/[<>]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, BIO_MAX)
    .trim();
  return maskPII(t).text;
}
