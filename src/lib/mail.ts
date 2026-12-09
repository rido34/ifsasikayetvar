import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/lib/env";
import { mailFrom } from "@/config/site";

// E-posta sağlayıcıları: Cloudflare Email Binding, Brevo, Resend veya yalnızca test için log.
export type MailProvider = "binding" | "brevo" | "resend" | "log";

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
  if (env("BREVO_API_KEY")) return "brevo";
  if (env("RESEND_API_KEY")) return "resend";
  return null;
}

/** E-posta gerçekten gönderilebiliyor mu? (şalter açık VE bir sağlayıcı bağlı) */
export const mailEnabled = () => mailProvider() !== null;

/** Gönderildiyse true. Kapalıysa veya hata olursa false (hata istek akışını bozmaz). */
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
    if (provider === "brevo") {
      const from = mailFrom();
      const match = /^(.*?)\s*<([^<>]+)>$/.exec(from);
      const sender = match ? { name: match[1].trim(), email: match[2].trim() } : { email: from.trim() };
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env("BREVO_API_KEY")!, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text }),
      });
      if (!r.ok) console.error(`[mail] Brevo hata ${r.status}: ${(await r.text()).slice(0, 300)}`);
      return r.ok;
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
