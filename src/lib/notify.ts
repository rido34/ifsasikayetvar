import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { mailEnabled, sendMail } from "@/lib/mail";
import { hmacHex, safeEqual } from "@/lib/util";
import { appUrl, SITE_NAME } from "@/config/site";

// Bildirimler: her zaman siteye (Notification tablosu) yazılır; e-posta yalnızca EMAIL_ENABLED açıksa ve kullanıcı kapatmadıysa gider.
// Hata asla çağıran işlemi bozmaz.
export type NotifyType = "COMPLAINT_APPROVED" | "COMPLAINT_REJECTED" | "COMPANY_REPLY" | "NEW_COMPLAINT" | "COMMENT_APPROVED" | "BLUETICK_APPROVED" | "BLUETICK_REJECTED" | "BLUETICK_EXPIRING" | "SUPPORT_REPLY" | "FIRM_REMINDER" | "SCAM_APPROVED" | "FIRM_PREMIUM_APPROVED" | "FIRM_PREMIUM_REJECTED" | "FIRM_PREMIUM_EXPIRING" | "FIRM_MONTHLY_SUMMARY" | "COMPLAINT_RESOLVED";

export async function unsubToken(userId: string): Promise<string> {
  return hmacHex(env("SESSION_SECRET") || "", `unsub:${userId}`);
}
export async function verifyUnsubToken(userId: string, t: string) {
  return safeEqual(await unsubToken(userId), t);
}

export async function notifyUser(userId: string, n: { type: NotifyType; title: string; body: string; link?: string }) {
  try {
    await db.notification.create({ data: { userId, type: n.type, title: n.title, body: n.body, link: n.link ?? null } });
    if (!mailEnabled()) return;
    const u = await db.user.findUnique({ where: { id: userId }, select: { email: true, notifyEmail: true, name: true } });
    if (!u || !u.notifyEmail) return;
    const url = n.link ? `${appUrl()}${n.link}` : appUrl();
    const unsub = `${appUrl()}/bildirim-tercihi?u=${userId}&t=${await unsubToken(userId)}`;
    await sendMail(
      u.email,
      `${SITE_NAME} - ${n.title}`,
      `Merhaba ${u.name},\n\n${n.body}\n\nGörüntüle: ${url}\n\n--\nBu e-postaları almak istemiyorsanız: ${unsub}\n`,
    );
  } catch (e) {
    console.error("[notify] hata", e);
  }
}

/** Bir firmaya bağlı tüm hesaplara bildirir (firma sahiplenilmişse). */
export async function notifyCompanyMembers(companyId: string, n: Parameters<typeof notifyUser>[1]) {
  try {
    const members = await db.user.findMany({ where: { companyId }, select: { id: true } });
    for (const m of members) await notifyUser(m.id, n);
  } catch (e) {
    console.error("[notify] firma bildirimi hatası", e);
  }
}

// ---------- Firmaya "hakkınızda şikayet var" e-postası ----------
const COMPANY_DAILY_CAP = 3; // firma başına 24 saatte en çok 3 e-posta
export const normEmail = (e: string) => e.trim().toLowerCase();

export async function companyUnsubToken(email: string) {
  return hmacHex(env("SESSION_SECRET") || "", `cunsub:${normEmail(email)}`);
}
export async function verifyCompanyUnsubToken(email: string, t: string) {
  return safeEqual(await companyUnsubToken(email), t);
}

/**
 * Admin bir şikayeti onaylayınca çağrılır. Şikayet başına EN FAZLA BİR kayıt/e-posta (CompanyMailLog.complaintId benzersiz),
 * çıkış yapmış adreslere asla gönderilmez, firma başına günlük üst sınır vardır. Her sonuç adminde görünür.
 */
export async function emailCompanyAboutComplaint(c: { id: string; title: string; body: string; companyId: string }) {
  try {
    const company = await db.company.findUnique({ where: { id: c.companyId } });
    if (!company?.contactEmail) return;
    const to = normEmail(company.contactEmail);
    if (await db.companyMailLog.findUnique({ where: { complaintId: c.id } })) return;
    let logId: string;
    try {
      logId = (await db.companyMailLog.create({ data: { companyId: company.id, complaintId: c.id, toEmail: to, status: "SENDING" } })).id;
    } catch {
      return; // eşzamanlı ikinci çağrı: tek kayıt kuralı
    }
    const set = (status: string) => db.companyMailLog.update({ where: { id: logId }, data: { status } });
    if (await db.companyEmailOptOut.findUnique({ where: { email: to } })) return void (await set("SKIPPED_OPTOUT"));
    if (!mailEnabled()) return void (await set("SKIPPED_OFF"));
    const sent = await db.companyMailLog.count({ where: { companyId: company.id, status: "SENT", createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } } });
    if (sent >= COMPANY_DAILY_CAP) return void (await set("SKIPPED_CAP"));
    const excerptText = c.body.length > 200 ? c.body.slice(0, 200).trimEnd() + "…" : c.body;
    const unsub = `${appUrl()}/firma-bildirim-iptal?e=${encodeURIComponent(to)}&t=${await companyUnsubToken(to)}`;
    const ok = await sendMail(
      to,
      `${SITE_NAME} - Hakkınızda şikayet var`,
      `Merhaba,\n\n${company.name} hakkında ${SITE_NAME} üzerinde yeni bir şikayet yayınlandı:\n\n"${c.title}"\n${excerptText}\n\nŞikayeti görüntüle: ${appUrl()}/sikayet/${c.id}\nFirma hesabınızı sahiplenip cevap verin: ${appUrl()}/firma/${company.slug}/sahiplen\n\n--\nBu tür e-postaları almak istemiyorsanız: ${unsub}\n`,
    );
    await set(ok ? "SENT" : "FAILED");
  } catch (e) {
    console.error("[notify] firma e-postası hatası", e);
  }
}
