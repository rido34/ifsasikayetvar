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

export type MailSendResult = { ok: boolean; error?: string };

export function parseMailFrom(value: string): { name: string; email: string } {
  const raw = value.trim();
  const match = /^(.*)<([^>]+)>$/.exec(raw);
  if (match) {
    const name = match[1].trim();
    const email = match[2].trim();
    if (name && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return { name, email };
  }
  return { name: "İfşa Şikayetvar", email: value };
}

export async function sendMailDetailed(to: string, subject: string, text: string, options: MailOptions = {}): Promise<MailSendResult> {
  const provider = mailProvider(options.force);
  if (!provider) {
    console.log(`[mail-off] to=${to} subject=${subject}`);
    return { ok: false, error: "E-posta sağlayıcısı etkin değil veya yapılandırılmamış." };
  }
  try {
    if (provider === "log") {
      console.log(`[mail-log] to=${to} subject=${subject}\\n${text}\\n[/mail-log]`);
      return { ok: true };
    }
    if (provider === "binding") {
      await emailBinding()!.send({ to, from: mailFrom(), subject, text });
      if (options.attachments?.length || options.html) {
        return { ok: false, error: "E-posta bağlaması HTML veya ekleri desteklemiyor." };
      }
      return { ok: true };
    }
    if (provider === "brevo") {
      const primary = parseMailFrom(mailFrom());
      const fallbackValue = env("MAIL_FROM_FALLBACK");
      const sendWith = async (sender: { name: string; email: string }) => {
        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": env("BREVO_API_KEY")!, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            sender, to: [{ email: to }], subject, textContent: text,
            ...(options.html ? { htmlContent: options.html } : {}),
            ...(options.attachments?.length ? { attachment: options.attachments } : {}),
          }),
        });
        if (response.ok) return { ok: true } as MailSendResult;
        const detail = (await response.text()).slice(0, 1000);
        return { ok: false, error: `Brevo HTTP ${response.status}: ${detail || response.statusText}` } as MailSendResult;
      };
      const first = await sendWith(primary);
      if (first.ok || !fallbackValue?.trim()) {
        if (!first.ok) console.error("[mail] Brevo gönderim hatası:", first.error);
        return first;
      }
      const fallback = parseMailFrom(fallbackValue);
      const second = await sendWith(fallback);
      if (!second.ok) console.error("[mail] Brevo yedek gönderen de başarısız:", second.error);
      return second;
    }
    const from = mailFrom();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [to], subject, text,
        ...(options.html ? { html: options.html } : {}),
        ...(options.attachments?.length ? { attachments: options.attachments.map(a => ({ filename: a.name, content: a.content })) } : {}),
      }),
    });
    if (response.ok) return { ok: true };
    const detail = (await response.text()).slice(0, 1000);
    const error = `Resend HTTP ${response.status}: ${detail || response.statusText}`;
    console.error("[mail] Resend gönderim hatası:", error);
    return { ok: false, error };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[mail] gönderilemedi", message);
    return { ok: false, error: message };
  }
}

export async function sendMail(to: string, subject: string, text: string, options: MailOptions = {}): Promise<boolean> {
  return (await sendMailDetailed(to, subject, text, options)).ok;
}
