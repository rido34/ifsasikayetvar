// Paylaşım metinleri ve şikayet durumu (OG etiketleri + paylaşım görseli). Şikayetçi adı burada ASLA kullanılmaz.
import type { Pill } from "./og/image";

export type ShareStatus = { key: "resolved" | "replied" | "waiting"; label: string; pill: Pill };
export function complaintShareStatus(resolved: boolean, hasCompanyReply: boolean): ShareStatus {
  if (resolved) return { key: "resolved", label: "Çözüldü", pill: { text: "Çözüldü", bg: [209, 250, 229], fg: [4, 120, 87] } };
  if (hasCompanyReply) return { key: "replied", label: "Firma cevap verdi", pill: { text: "Firma cevap verdi", bg: [204, 251, 241], fg: [17, 94, 89] } };
  return { key: "waiting", label: "Cevap bekleniyor", pill: { text: "Cevap bekleniyor", bg: [254, 243, 199], fg: [146, 64, 14] } };
}
/** Paylaşım metni: başlık + firma + durum (yazar adı yok) */
export function complaintShareText(title: string, company: string, status: string) {
  return `${company} şikayeti (${status}): ${title}`;
}
