import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/lib/env";
import { mailFrom } from "@/config/site";

export type MailProvider = "binding" | "brevo" | "resend" | "log";
export type MailAttachment = { content: string; name: string };
export type MailOptions = { html?: string; attachments?: MailAttachment[]; force?: boolean };
type EmailBinding = { send(m: { to: string; from: string; subject: string; text: string }): Promise<unknown> };

function emailBinding(): EmailBinding | null {
  try {
    const b = (getCloudflareContext().env as unknown as Record<string, unknown>).EMAIL as EmailBinding | undefined;
    return b && typeof b.send === "function" ? b : null;
  } catch { return null; }
}
export function mailProvider(force = false): MailProvider | null {
  if (!force && env("EMAIL_ENABLED") !== "true") return null;
  const preferred = env("MAIL_PROVIDER");
  if (preferred === "log") return "log";
  if (preferred === "brevo" && env("BREVO_API_KEY")) return "brevo";
  if (preferred === "resend" && env("RESEND_API_KEY")) return "resend";
  if (preferred === "binding" && emailBinding()) return "binding";
  if (emailBinding()) return "binding";
  if (env("BREVO_API_KEY")) return "brevo";
  if (env("RESEND_API_KEY")) return "resend";
  return null;
}
export const mailEnabled = () => mailProvider() !== null;

export async function sendMail(to: string, subject: string, text: string, options: MailOptions = {}): Promise<boolean> {
  const provider = mailProvider(options.force);
  if (!provider) { console.log(`[mail-off] to=${to} subject=${subject}`); return false; }
  try {
    if (provider === "log") { console.log(`[mail-log] to=${to} subject=${subject}\n${text}\n[/mail-log]`); return true; }
    if (provider === "binding") {
      await emailBinding()!.send({ to, from: mailFrom(), subject, text });
      return !options.attachments?.length && !options.html;
    }
    const from = mailFrom();
    const match = /^(.*?)\\s*<([^<>]+)>$/.exec(from);
    const sender = match ? { name: match[1].trim(), email: match[2].trim() } : { email: from.trim() };
    if (provider === "brevo") {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env("BREVO_API_KEY")!, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender, to: [{ email: to }], subject, textContent: text,
          ...(options.html ? { htmlContent: options.html } : {}),
          ...(options.attachments?.length ? { attachment: options.attachments } : {}),
        }),
      });
      if (!r.ok) console.error(`[mail] Brevo hata ${r.status}: ${(await r.text()).slice(0, 300)}`);
      return r.ok;
    }
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, ...(options.html ? { html: options.html } : {}), ...(options.attachments?.length ? { attachments: options.attachments.map(a => ({ filename: a.name, content: a.content })) } : {}) }),
    });
    if (!r.ok) console.error(`[mail] Resend hata ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.ok;
  } catch (e) { console.error("[mail] gönderilemedi", e); return false; }
}
