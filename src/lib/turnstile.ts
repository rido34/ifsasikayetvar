import { env } from "@/lib/env";

// Cloudflare Turnstile (ücretsiz robot doğrulaması). Hem TURNSTILE_SITEKEY hem TURNSTILE_SECRET tanımlıysa AÇIK,
// aksi halde kapalıdır (site eskisi gibi çalışır). Etkinleştirme: scripts/mcp-deploy/enable-turnstile.js
export const turnstileSiteKey = () => (turnstileEnabled() ? env("TURNSTILE_SITEKEY") : undefined);
export const turnstileEnabled = () => !!env("TURNSTILE_SITEKEY") && !!env("TURNSTILE_SECRET");

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Doğrulama geçtiyse (veya Turnstile kapalıysa) null, değilse kullanıcıya gösterilecek Türkçe hata. */
export async function verifyTurnstile(fd: FormData, ip?: string): Promise<string | null> {
  if (!turnstileEnabled()) return null;
  const token = fd.get("cf-turnstile-response");
  if (typeof token !== "string" || !token || token.length > 2048) return "Lütfen robot doğrulamasının tamamlanmasını bekleyin ve tekrar deneyin.";
  try {
    const body = new URLSearchParams({ secret: env("TURNSTILE_SECRET")!, response: token });
    if (ip) body.set("remoteip", ip);
    const r = await fetch(VERIFY_URL, { method: "POST", body });
    const j = (await r.json()) as { success?: boolean };
    return j.success ? null : "Robot doğrulaması başarısız oldu. Lütfen tekrar deneyin.";
  } catch (e) {
    console.error("[turnstile] siteverify hatası", e);
    return "Robot doğrulaması şu an yapılamadı. Lütfen biraz sonra tekrar deneyin.";
  }
}
