// Ücretli "Premium firma" paketi kuralları (saf işlevler). Ücretsiz onaylı firma rozetinden (✔, claimed) ayrıdır.
export { isVerified as isPremium, extendVerified as extendPremium } from "./verified";
export const DEFAULT_FIRM_PRICE_TL = 499; // yönetimden değiştirilebilir (Setting "firmPremiumPrice")
export const FIRM_PREMIUM_DAYS = 30;
export const FIRM_REMIND_DAYS = 3;
export const TEMPLATE_MAX = 20;
export const TEMPLATE_TITLE_MAX = 60;
export const TEMPLATE_BODY_MAX = 2000;

/** Şablon doğrulama; hata mesajı ya da temizlenmiş değer */
export function cleanTemplate(title: string, body: string): { title: string; body: string } | { error: string } {
  const t = title.trim().replace(/\s+/g, " ");
  const b = body.trim();
  if (t.length < 2 || t.length > TEMPLATE_TITLE_MAX) return { error: `Şablon adı 2–${TEMPLATE_TITLE_MAX} karakter olmalı.` };
  if (b.length < 5 || b.length > TEMPLATE_BODY_MAX) return { error: `Şablon metni 5–${TEMPLATE_BODY_MAX} karakter olmalı.` };
  return { title: t, body: b };
}

/** Şablondaki yer tutucular: {musteri} → "Değerli müşterimiz", {firma} → firma adı (şikayetçi adı kullanılmaz: anonimlik korunur). */
export function fillTemplate(body: string, firm: string): string {
  return body.replace(/\{musteri\}/gi, "Değerli müşterimiz").replace(/\{firma\}/gi, firm);
}
