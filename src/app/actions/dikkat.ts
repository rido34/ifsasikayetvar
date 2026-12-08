"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, requireAdmin } from "@/lib/session";
import { checkRate } from "@/lib/ratelimit";
import { clientInfo } from "@/lib/request";
import { canInteract } from "@/lib/access";
import { maskPII } from "@/lib/pii";
import { sendMail } from "@/lib/mail";
import { verifyTurnstile } from "@/lib/turnstile";
import { notifyUser } from "@/lib/notify";
import { adminNotifyEmail, SITE_NAME } from "@/config/site";
import { KIND_LABEL, isScamKind, normalizeScam, parseComplaintRefs } from "@/lib/scam";
import type { FormState } from "./auth";

async function recount(entryId: string) {
  const n = await db.scamReport.count({ where: { entryId, status: "APPROVED" } });
  await db.scamEntry.update({ where: { id: entryId }, data: { reportCount: n, updatedAt: new Date() } });
}

// ---------- Üye: bildirim ----------
export async function submitScamReport(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Bildirim için giriş yapmalısınız." };
  if (!canInteract(user)) return { error: "Önce e-posta adresinizi doğrulamalısınız." };
  const kind = String(fd.get("kind") || "");
  if (!isScamKind(kind)) return { error: "Tür seçin." };
  const value = normalizeScam(kind, String(fd.get("value") || ""), String(fd.get("platform") || ""));
  if (!value) {
    const hint: Record<string, string> = { PHONE: "Geçerli bir telefon numarası yazın (ör. 0532 123 45 67).", IBAN: "Geçerli bir IBAN yazın (ör. TR12 0006 …); kontrol hanesi tutmuyor olabilir.", WEBSITE: "Geçerli bir web sitesi adresi yazın (ör. ornek-magaza.com). Sosyal medya için “Sosyal medya” türünü seçin.", SOCIAL: "Profil bağlantısını yapıştırın (ör. instagram.com/hesap) ya da platform seçip @kullaniciadi yazın." };
    return { error: hint[kind] };
  }
  const refs = parseComplaintRefs(String(fd.get("complaints") || ""));
  if (!refs.length) return { error: "En az bir yayındaki şikayetin bağlantısını ekleyin (bildirimler şikayetlere dayanmalı)." };
  const found = await db.complaint.findMany({ where: { id: { in: refs }, status: "APPROVED" }, select: { id: true } });
  if (found.length !== refs.length) return { error: "Eklediğiniz şikayet bağlantılarından biri bulunamadı ya da henüz yayında değil." };
  const limited = await checkRate("scamReport", `u:${user.id}`);
  if (limited) return { error: limited };
  const note = String(fd.get("note") || "").trim().slice(0, 500);
  let entry = await db.scamEntry.findUnique({ where: { kind_value: { kind, value } } });
  if (!entry) {
    try { entry = await db.scamEntry.create({ data: { kind, value } }); } catch { entry = await db.scamEntry.findUnique({ where: { kind_value: { kind, value } } }); }
  }
  if (!entry) return { error: "Kayıt oluşturulamadı, tekrar deneyin." };
  if (await db.scamReport.findUnique({ where: { entryId_userId: { entryId: entry.id, userId: user.id } } })) return { error: "Bu kaydı daha önce bildirdiniz. Teşekkürler!" };
  await db.scamReport.create({ data: { entryId: entry.id, userId: user.id, complaintIds: found.map((f) => f.id).join(","), note: note ? maskPII(note).text : null } });
  if (entry.status === "REJECTED") await db.scamEntry.update({ where: { id: entry.id }, data: { status: "PENDING", updatedAt: new Date() } });
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - Yeni Dikkat bildirimi`, `${KIND_LABEL[kind]} bildirimi geldi (kayıt ${entry.id}). Yönetim panelinde "Dikkat listesi" sekmesine bakın.`);
  return { ok: "Bildirimin alındı. Moderatör şikayetlerle birlikte inceledikten sonra listede yayınlanır." };
}

// ---------- Herkes: itiraz / kaldırma talebi ----------
const objectionSchema = z.object({
  entryId: z.string().min(5).max(40),
  name: z.string().trim().min(2, "Ad soyad yazın.").max(80),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta yazın.").max(120),
  message: z.string().trim().min(20, "Açıklama en az 20 karakter olmalı.").max(3000),
});
export async function submitScamObjection(_: FormState, fd: FormData): Promise<FormState> {
  if (String(fd.get("website") || "")) return { ok: "İtirazınız alındı." };
  const p = objectionSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const { ip } = await clientInfo();
  const limited = await checkRate("scamObjection", `ip:${ip}`);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  const e = await db.scamEntry.findUnique({ where: { id: p.data.entryId } });
  if (!e || !["REVIEW", "APPROVED"].includes(e.status)) return { error: "Kayıt bulunamadı." };
  await db.scamObjection.create({ data: { entryId: e.id, name: p.data.name, email: p.data.email, message: maskPII(p.data.message).text, ip } });
  // İtiraz gelince "Onaylı uyarı" etiketi, yönetici karar verene kadar "İnceleniyor"a düşer.
  if (e.status === "APPROVED") await db.scamEntry.update({ where: { id: e.id }, data: { status: "REVIEW", updatedAt: new Date() } });
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - Dikkat listesi itirazı`, `${p.data.name} <${p.data.email}> kayıt ${e.id} için itiraz etti:\n\n${p.data.message}`);
  revalidatePath("/dikkat", "layout");
  return { ok: "İtirazınız alındı. Kayıt inceleme süresince “İnceleniyor” olarak gösterilir; sonucu e-posta ile bildiririz." };
}

// ---------- Yönetici ----------
async function log(adminId: string, action: string, targetId: string, note?: string) {
  await db.moderationLog.create({ data: { adminId, action, targetType: "ScamEntry", targetId, note } });
}
function back(fd: FormData) {
  revalidatePath("/dikkat", "layout");
  const to = String(fd.get("back") || "");
  redirect(to.startsWith("/admin") ? to : "/admin?sekme=dikkat");
}

/** Bekleyen bildirimler hakkında karar: approve = "Onaylı uyarı", review = "İnceleniyor" olarak yayınla, reject = reddet. */
export async function decideScam(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const decision = String(fd.get("decision"));
  const e = await db.scamEntry.findUnique({ where: { id } });
  if (!e) return back(fd);
  if (decision === "reject") {
    await db.scamReport.updateMany({ where: { entryId: id, status: "PENDING" }, data: { status: "REJECTED" } });
    const left = await db.scamReport.count({ where: { entryId: id, status: "APPROVED" } });
    if (!left) await db.scamEntry.update({ where: { id }, data: { status: "REJECTED", updatedAt: new Date() } });
    await log(a.id, "SCAM_REJECT", id);
    return back(fd);
  }
  if (decision !== "approve" && decision !== "review") return back(fd);
  const pending = await db.scamReport.findMany({ where: { entryId: id, status: "PENDING" }, select: { userId: true } });
  await db.scamReport.updateMany({ where: { entryId: id, status: "PENDING" }, data: { status: "APPROVED" } });
  // Yönetici gizlediyse yeni bildirim kendiliğinden yeniden yayınlamaz (yalnızca açıkça "göster" ile).
  if (e.status !== "HIDDEN") await db.scamEntry.update({ where: { id }, data: { status: decision === "approve" ? "APPROVED" : "REVIEW", approvedAt: e.approvedAt ?? new Date() } });
  await recount(id);
  await log(a.id, decision === "approve" ? "SCAM_APPROVE" : "SCAM_REVIEW", id);
  for (const r of pending) await notifyUser(r.userId, { type: "SCAM_APPROVED", title: "Dikkat bildirimin yayında", body: "Gönderdiğin bildirim incelendi ve Dikkat listesinde yayınlandı. Teşekkürler!", link: `/dikkat/${id}` });
  back(fd);
}

export async function setScamStatus(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  if (!["APPROVED", "REVIEW", "HIDDEN"].includes(status)) return back(fd);
  const reason = String(fd.get("reason") || "").trim().slice(0, 300) || null;
  await db.scamEntry.update({ where: { id }, data: { status, hiddenReason: status === "HIDDEN" ? reason : null, updatedAt: new Date() } });
  await log(a.id, `SCAM_${status}`, id, reason ?? undefined);
  back(fd);
}

/** İtiraz kararı: hide = kaydı gizle, review = "İnceleniyor" bırak, approve = "Onaylı uyarı"ya geri al. İtiraz kapanır. */
export async function decideObjection(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const d = String(fd.get("decision"));
  const o = await db.scamObjection.findUnique({ where: { id } });
  if (!o || o.status !== "NEW") return back(fd);
  const status = d === "hide" ? "HIDDEN" : d === "approve" ? "APPROVED" : "REVIEW";
  await db.scamEntry.update({ where: { id: o.entryId }, data: { status, hiddenReason: status === "HIDDEN" ? "İtiraz üzerine gizlendi" : null, updatedAt: new Date() } });
  await db.scamObjection.update({ where: { id }, data: { status: "DONE", decision: d } });
  await log(a.id, "SCAM_OBJECTION", o.entryId, d);
  await sendMail(o.email, `${SITE_NAME} - İtirazınız sonuçlandı`, `Merhaba ${o.name},\n\nDikkat listesindeki kayıt hakkındaki itirazınız incelendi. Sonuç: ${status === "HIDDEN" ? "kayıt yayından kaldırıldı" : status === "APPROVED" ? "kayıt kullanıcı bildirimleri ve şikayetlerle desteklendiği için yayında kalıyor" : "kayıt incelemede olarak gösterilmeye devam ediyor"}.\n`);
  back(fd);
}
