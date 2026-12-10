"use server";
import { isVerified } from "@/lib/verified";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normEmail, verifyCompanyUnsubToken } from "@/lib/notify";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, requireUser } from "@/lib/session";
import { clientInfo } from "@/lib/request";
import { maskPII } from "@/lib/pii";
import { checkRate } from "@/lib/ratelimit";
import { sendMail } from "@/lib/mail";
import { canInteract } from "@/lib/access";
import { verifyTurnstile } from "@/lib/turnstile";
import { adminNotifyEmail, COMMENT_MAX, REPORT_REASONS, SITE_NAME } from "@/config/site";
import { canInteractWithComplaint } from "@/lib/sample-content";
import type { FormState } from "./auth";

const NEED_VERIFY = "Önce e-posta adresinizi doğrulamalısınız.";

export async function addComment(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Yorum yazmak için giriş yapmalısınız." };
  if (!canInteract(user)) return { error: NEED_VERIFY };
  const complaintId = String(fd.get("complaintId") || "");
  const bodyRaw = String(fd.get("body") || "").trim();
  if (bodyRaw.length < 2) return { error: "Yorum en az 2 karakter olmalı." };
  if (bodyRaw.length > COMMENT_MAX) return { error: `Yorum en fazla ${COMMENT_MAX.toLocaleString("tr-TR")} karakter olabilir.` };
  const c = await db.complaint.findUnique({ where: { id: complaintId }, select: { id: true, status: true, userId: true, companyId: true, title: true, isSample: true } });
  if (!c || c.status !== "APPROVED" || !canInteractWithComplaint(c.isSample)) return { error: "Şikayet bulunamadı." };
  const { ip } = await clientInfo();
  const limited = (await checkRate("comment", `u:${user.id}`)) || (await checkRate("commentIp", `ip:${ip}`));
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  // Şikayet sahibi, firma yetkilisi ve yönetici yorumları doğrudan yayınlanır; diğerleri admin onayına düşer.
  const trusted = user.id === c.userId || (!!user.companyId && user.companyId === c.companyId) || user.role === "ADMIN" || isVerified(user.verifiedUntil); // mavi tikli üyenin yorumu moderasyon beklemeden yayınlanır (PII maskesi yine uygulanır)
  const created = await db.comment.create({
    data: { complaintId, userId: user.id, anonymous: fd.get("anonymous") === "on", body: maskPII(bodyRaw).text, ip, status: trusted ? "APPROVED" : "PENDING", approvedAt: trusted ? new Date() : null },
  });
  if (!trusted) await sendMail(adminNotifyEmail(), `${SITE_NAME} - Onay bekleyen yeni yorum`, `"${c.title}" şikayetine yeni yorum (${created.id}). Yönetim panelinden onaylayın.`);
  revalidatePath(`/sikayet/${complaintId}`);
  return { ok: trusted ? "Yorumunuz yayınlandı." : "Yorumunuz alındı. Moderatör onayından sonra yayınlanacak (şimdilik yalnızca siz görebilirsiniz)." };
}

export async function reportComment(_: FormState, fd: FormData): Promise<FormState> {
  const commentId = String(fd.get("commentId") || "");
  const reason = String(fd.get("reason") || "");
  const details = String(fd.get("details") || "").slice(0, 1000);
  if (!REPORT_REASONS.includes(reason)) return { error: "Bir bildirim sebebi seçin." };
  const cm = await db.comment.findUnique({ where: { id: commentId }, select: { status: true, complaint: { select: { isSample: true } } } });
  if (!cm || cm.status !== "APPROVED" || !canInteractWithComplaint(cm.complaint.isSample)) return { error: "Yorum bulunamadı." };
  const user = await currentUser();
  const { ip } = await clientInfo();
  const limited = await checkRate("report", `ip:${ip}`);
  if (limited) return { error: limited };
  await db.commentReport.create({ data: { commentId, reason, details: details || null, ip, reporterId: user?.id } });
  return { ok: "Bildiriminiz alındı. Moderatörlerimiz inceleyecek." };
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "Ad soyad yazın").max(100),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta yazın").max(120),
  subject: z.string().trim().min(3, "Konu yazın").max(120),
  message: z.string().trim().min(20, "Mesajınız en az 20 karakter olmalı").max(5000, "Mesajınız en fazla 5000 karakter olabilir"),
});

export async function sendContact(_: FormState, fd: FormData): Promise<FormState> {
  // Bal küpü alanı: botlar doldurur; sessizce başarılı gibi davran.
  if (String(fd.get("website") || "")) return { ok: "Mesajınız alındı. Teşekkürler!" };
  const parsed = contactSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const { ip } = await clientInfo();
  const limited = await checkRate("contact", `ip:${ip}`);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  const user = await currentUser();
  const m = await db.contactMessage.create({ data: { ...d, ip, userId: user?.id ?? null } });
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - İletişim formu: ${d.subject}`, `${d.name} <${d.email}>\n\n${d.message}\n\n(Mesaj no: ${m.id})`);
  return { ok: "Mesajınız alındı. En kısa sürede e-posta ile dönüş yapacağız." };
}

/** Doğrulanmış (admin onaylı) firma yetkilisi kendi firmasının iletişim e-postasını ayarlar / siler. */
export async function setMyCompanyContactEmail(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/firma-paneli");
  if (!user.companyId || !user.company?.claimed) return { error: "Bu işlem yalnızca onaylı firma yetkilileri içindir." };
  if (!canInteract(user)) return { error: NEED_VERIFY };
  const raw = String(fd.get("contactEmail") || "").trim();
  if (!raw) {
    await db.company.update({ where: { id: user.companyId }, data: { contactEmail: null } });
    return { ok: "İletişim e-postası kaldırıldı." };
  }
  const p = z.string().email().max(120).safeParse(raw.toLowerCase());
  if (!p.success) return { error: "Geçerli bir e-posta yazın." };
  await db.company.update({ where: { id: user.companyId }, data: { contactEmail: p.data } });
  return { ok: "İletişim e-postası kaydedildi." };
}

/** Firma e-postalarından çıkış (imzalı link; giriş gerekmez). Çıkan adrese ASLA e-posta gönderilmez. */
export async function companyOptOut(fd: FormData) {
  const e = normEmail(String(fd.get("e") || ""));
  const t = String(fd.get("t") || "");
  if (e && (await verifyCompanyUnsubToken(e, t))) {
    await db.companyEmailOptOut.upsert({ where: { email: e }, create: { email: e }, update: {} });
    redirect(`/firma-bildirim-iptal?tamam=1`);
  }
  redirect(`/firma-bildirim-iptal`);
}
