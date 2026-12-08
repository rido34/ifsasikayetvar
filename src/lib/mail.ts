import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/lib/env";
import { mailFrom } from "@/config/site";

// E-posta soyutlaması. Dosya sistemine HİÇBİR ŞEY yazılmaz (Workers'ta dosya sistemi yoktur).
//
// Tek ana şalter: EMAIL_ENABLED="true". Kapalıyken (varsayılan) HİÇBİR e-posta gönderilmez:
//   - şifre sıfırlama kapalıdır, e-posta doğrulama istenmez (eski davranış), bildirimler yalnızca sitede görünür.
// Açıkken sağlayıcı sırası:
//   1) "EMAIL" send_email bağlaması (Cloudflare Email Service; kendi alan adınız + Workers Paid gerekir, bkz. DEPLOY.md)
//   2) RESEND_API_KEY (Resend; kendi alan adınızın doğrulanması gerekir)
//   3) MAIL_PROVIDER="log": yalnızca test/yerel geliştirme. Metni konsola yazar (üretimde ASLA kullanmayın).
export type MailProvider = "binding" | "resend" | "log";

type EmailBinding = { send(m: { to: string; from: string; subject: string; text: string }): Promise<unknown> };

function emailBinding(): EmailBinding | null {
  try {
    const b = (getCloudflareContext().env as unknown as Record<string, unknown>).EMAIL as EmailBinding | undefined;
    return b && typeof b.send === "function" ? b : null;
  } catch {
    return null;
  }
}

export function mailProvider(): MailProvider | null {
  if (env("EMAIL_ENABLED") !== "true") return null;
  if (env("MAIL_PROVIDER") === "log") return "log";
  if (emailBinding()) return "binding";
  if (env("RESEND_API_KEY")) return "resend";
  return null;
}

/** E-posta gerçekten gönderilebiliyor mu? (şalter açık VE bir sağlayıcı bağlı) */
export const mailEnabled = () => mailProvider() !== null;

/** Gönderildiyse true. Kapalıysa veya hata olursa false (hata asla istek akışını bozmaz). */
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const provider = mailProvider();
  if (!provider) {
    console.log(`[mail-off] to=${to} subject=${subject}`);
    return false;
  }
  try {
    if (provider === "log") {
      console.log(`[mail-log] to=${to} subject=${subject}\n${text}\n[/mail-log]`);
      return true;
    }
    if (provider === "binding") {
      await emailBinding()!.send({ to, from: mailFrom(), subject, text });
      return true;
    }
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: mailFrom(), to: [to], subject, text }),
    });
    if (!r.ok) console.error(`[mail] Resend hata ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.ok;
  } catch (e) {
    console.error("[mail] gönderilemedi", e);
    return false;
  }
}
