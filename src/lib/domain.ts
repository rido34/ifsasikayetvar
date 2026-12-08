// Firma sahiplenme: başvuranın iş e-postasının alan adı, firmanın web sitesi alan adıyla eşleşiyor mu?

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "hotmail.com", "hotmail.com.tr", "outlook.com", "outlook.com.tr", "live.com", "msn.com", "yahoo.com", "yahoo.com.tr",
  "yandex.com", "yandex.com.tr", "yandex.ru", "icloud.com", "me.com", "mail.com", "proton.me", "protonmail.com", "gmx.com", "aol.com", "ymail.com", "mynet.com", "e-posta.com",
]);

/** "https://www.Firma.com.tr/yol" → "firma.com.tr"; geçersizse null. */
export function websiteDomain(website: string | null | undefined): string | null {
  const w = (website || "").trim();
  if (!w) return null;
  try {
    const host = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(w) ? w : `https://${w}`).hostname.toLowerCase().replace(/\.$/, "");
    const d = host.replace(/^www\./, "");
    return d.includes(".") ? d : null;
  } catch {
    return null;
  }
}

export function emailDomain(email: string | null | undefined): string | null {
  const m = /@([^@\s]+)$/.exec((email || "").trim().toLowerCase());
  return m ? m[1].replace(/\.$/, "") : null;
}

export type DomainCheck = { status: "match" | "mismatch" | "free" | "no-site" | "no-email"; emailDomain: string | null; siteDomain: string | null };

/** match: aynı alan adı ya da e-posta alt alan adı (mail.firma.com); free: ücretsiz e-posta sağlayıcısı; no-site: firma sitesi kayıtlı değil. */
export function checkClaimDomain(workEmail: string, website: string | null | undefined): DomainCheck {
  const e = emailDomain(workEmail);
  const s = websiteDomain(website);
  if (!e) return { status: "no-email", emailDomain: e, siteDomain: s };
  if (FREE_MAIL.has(e)) return { status: "free", emailDomain: e, siteDomain: s };
  if (!s) return { status: "no-site", emailDomain: e, siteDomain: s };
  return { status: e === s || e.endsWith("." + s) ? "match" : "mismatch", emailDomain: e, siteDomain: s };
}
