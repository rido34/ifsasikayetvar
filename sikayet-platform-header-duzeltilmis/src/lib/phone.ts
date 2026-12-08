// Türkiye cep telefonu: boşluk, tire, parantez, nokta atılır; +90 / 90 / 0 önekleri kabul edilir. Sonuç: +905XXXXXXXXX.
export function normalizeTrMobile(input: string): string | null {
  const raw = input.trim().replace(/[\s\-().]/g, "");
  if (!raw) return null;
  let d = raw.startsWith("+") ? raw.slice(1) : raw;
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("0090")) d = d.slice(4);
  else if (d.startsWith("90") && d.length === 12) d = d.slice(2);
  else if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  return /^5\d{9}$/.test(d) ? `+90${d}` : null;
}

/** Yalnızca sahibine/admine gösterim: +90 5XX XXX XX XX */
export function formatTrMobile(p: string | null | undefined): string {
  if (!p) return "";
  const m = /^\+90(5\d{2})(\d{3})(\d{2})(\d{2})$/.exec(p);
  return m ? `+90 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : p;
}

export const PHONE_INVALID = "Geçerli bir Türkiye cep telefonu girin (ör. 0532 123 45 67).";
export const PHONE_TAKEN = "Bu telefon numarası başka bir hesapta kayıtlı.";
