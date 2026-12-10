"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "next/navigation";
import { pingIndexNow } from "@/lib/indexnow";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { sendMail, mailEnabled } from "@/lib/mail";
import { normalizeTr } from "@/lib/search";
import { maskPII } from "@/lib/pii";
import { appUrl, SITE_NAME } from "@/config/site";
import { deleteUpload } from "@/lib/storage";
import { sendAnnouncement } from "@/lib/announce";
import { ANNOUNCE_BODY_MAX, ANNOUNCE_TITLE_MAX, isAudience, sanitizePlain, type Audience } from "@/lib/text";
import { activeTier } from "@/lib/plans";
import { emailCompanyAboutComplaint, notifyCompanyMembers, notifyUser } from "@/lib/notify";
import samplePack from "../../../data/sample-complaints-300.json";

async function log(adminId: string, action: string, targetType: string, targetId: string, note?: string) {
  await db.moderationLog.create({ data: { adminId, action, targetType, targetId, note } });
}

function back(fd: FormData) {
  revalidatePath("/", "layout");
  const to = String(fd.get("back") || "/admin");
  redirect(to.startsWith("/admin") ? to : "/admin");
}

export async function approveComplaint(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const prev = await db.complaint.findUnique({ where: { id }, select: { status: true } });
  const pending = await db.complaint.findUniqueOrThrow({ where: { id } });
  let companyId = pending.companyId;
  // Firma kaydı önce hazırlanır; şikayet tek güncellemede doğru firmaya bağlanıp yayınlanır.
  if (pending.guestSubmission && pending.guestCompanyName) {
    const name = pending.guestCompanyName.trim();
    const nameNorm = normalizeTr(name);
    let company = await db.company.findFirst({ where: { nameNorm } });
    if (!company) {
      const base = nameNorm.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "firma";
      let slug = base;
      for (let n = 2; await db.company.findUnique({ where: { slug } }); n++) slug = base + "-" + n;
      company = await db.company.create({ data: { name, nameNorm, slug } });
    }
    companyId = company.id;
  }
  const firstApproval = !!prev && prev.status !== "APPROVED";
  const promotionUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const c = await db.complaint.update({ where: { id }, data: { status: "APPROVED", approvedAt: new Date(), ...(firstApproval ? { promotionUntil } : {}), rejectReason: null, companyId, guestCompanyName: null }, include: { user: true } });
  await log(a.id, "APPROVE", "Complaint", id);
  // Yalnızca ilk kez yayına alınırken bildir (tekrar onayda çift bildirim gitmesin).
  if (prev && prev.status !== "APPROVED") {
    if (c.guestSubmission) {
      if (c.guestEmail) await sendMail(c.guestEmail, SITE_NAME + " - Şikayetiniz yayınlandı", "Merhaba" + (c.guestName ? " " + c.guestName : "") + ",\n\n\"" + c.title + "\" başlıklı şikayetiniz onaylandı ve yayınlandı: " + appUrl() + "/sikayet/" + c.id + "\n");
    } else {
      await notifyUser(c.userId, { type: "COMPLAINT_APPROVED", title: "Şikayetiniz yayında", body: `"${c.title}" başlıklı şikayetiniz onaylandı ve yayınlandı.`, link: `/sikayet/${c.id}` });
    }
    // Yeni şikayet bildirimi anında (sitede; e-posta açıksa e-postayla): ücretli firma paketlerinin (Standart ve üstü) özelliğidir.
    const co = await db.company.findUnique({ where: { id: c.companyId }, select: { premiumUntil: true, planTier: true } });
    if (co && activeTier(co)) await notifyCompanyMembers(c.companyId, { type: "NEW_COMPLAINT", title: "Firmanız hakkında yeni şikayet", body: `Firmanız hakkında yeni bir şikayet yayınlandı: "${c.title}". Cevap verebilirsiniz.`, link: `/sikayet/${c.id}` });
    await emailCompanyAboutComplaint(c);
    await pingIndexNow([`/sikayet/${c.id}`, "/sikayetler", "/sitemap.xml"]);
  }
  back(fd);
}


/** İlk kez onaylanan her şikayeti 7 gün süreyle tanıtım alanına alır. */
export async function promoteExistingComplaints(fd: FormData) {
  const a = await requireAdmin();
  if (fd.get("confirm") !== "yes") redirect("/admin?sekme=tanitim&hata=onay");
  const until = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const result = await db.complaint.updateMany({ where: { status: "APPROVED" }, data: { promotionUntil: until } });
  await log(a.id, "BULK_PROMOTE_COMPLAINTS", "Complaint", "ALL_APPROVED", `${result.count} şikayet · 7 gün · tanıtım hedefi 10.000–20.000 görüntülenme; gerçek sayaçlar değişmedi`);
  revalidatePath("/", "layout");
  redirect(`/admin?sekme=tanitim&mesaj=${result.count}`);
}

/** Tek bir şikâyetin otomatik tanıtımını yönetici panelinden kaldırır. */
export async function removeComplaintPromotion(fd: FormData) {
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const complaint = await db.complaint.findUnique({ where: { id }, select: { id: true, promotionUntil: true } });
  if (!complaint) redirect("/admin?sekme=tanitim&hata=sikayet-bulunamadi");
  if (complaint.promotionUntil) {
    await db.complaint.update({ where: { id }, data: { promotionUntil: null } });
    await log(admin.id, "REMOVE_COMPLAINT_PROMOTION", "Complaint", id);
  }
  revalidatePath("/", "layout");
  const to = String(fd.get("back") || "/admin?sekme=tanitim");
  redirect(to.startsWith("/admin") ? to : "/admin?sekme=tanitim");
}

/** Onay kutusuyla tüm aktif otomatik tanıtımları topluca kapatır. */
export async function removeAllComplaintPromotions(fd: FormData) {
  const admin = await requireAdmin();
  if (fd.get("confirm") !== "yes") redirect("/admin?sekme=tanitim&hata=kaldirma-onay");
  const result = await db.complaint.updateMany({
    where: { status: "APPROVED", promotionUntil: { gt: new Date() } },
    data: { promotionUntil: null },
  });
  await log(admin.id, "REMOVE_ALL_COMPLAINT_PROMOTIONS", "Complaint", "ALL_ACTIVE", `${result.count} aktif tanıtım kaldırıldı`);
  revalidatePath("/", "layout");
  redirect("/admin?sekme=tanitim&kaldirildi=" + result.count);
}

export async function rejectComplaint(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const reason = String(fd.get("reason") || "Yayın kurallarına uygun değil").slice(0, 500);
  const c = await db.complaint.update({ where: { id }, data: { status: "REJECTED", rejectReason: reason }, include: { user: true } });
  await log(a.id, "REJECT", "Complaint", id, reason);
  if (c.guestSubmission) {
    if (c.guestEmail) await sendMail(c.guestEmail, SITE_NAME + " - Şikayetiniz yayınlanmadı", "Merhaba" + (c.guestName ? " " + c.guestName : "") + ",\n\n\"" + c.title + "\" başlıklı şikayetiniz yayınlanmadı. Sebep: " + reason + "\n");
  } else {
    await notifyUser(c.userId, { type: "COMPLAINT_REJECTED", title: "Şikayetiniz yayınlanmadı", body: `"${c.title}" başlıklı şikayetiniz yayınlanmadı. Sebep: ${reason}`, link: `/sikayet/${c.id}` });
  }
  back(fd);
}

/** Yalnızca yönetici yetkisiyle, şikayet sahibine kayıtla ilgili doğrudan e-posta gönderir. */
export async function sendComplaintMessage(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id") || "");
  const subject = sanitizePlain(String(fd.get("subject") || ""), 120);
  const message = sanitizePlain(String(fd.get("message") || ""), 4000);
  const c = await db.complaint.findUnique({ where: { id }, include: { user: { select: { email: true, name: true } } } });
  const fail = (reason: string): never => redirect(`/admin/sikayet/${id}?epostahata=${reason}`);
  if (!c) redirect("/admin");
  if (subject.length < 3) fail("konu");
  if (message.length < 5) fail("mesaj");
  const to = (c.guestSubmission ? c.guestEmail : c.user.email) || fail("adres");
  if (!mailEnabled()) fail("kapali");
  const sent = await sendMail(
    to,
    `${SITE_NAME} - ${subject}`,
    `Merhaba${c.guestSubmission ? (c.guestName ? " " + c.guestName : "") : " " + c.user.name},\n\n${message}\n\nŞikayet referansı: ${c.id}\n${appUrl()}/sikayet/${c.id}\n`,
  );
  await log(a.id, "SEND_COMPLAINT_EMAIL", "Complaint", id, `${to} · ${sent ? "SENT" : "FAILED"} · ${subject}`);
  redirect(`/admin/sikayet/${id}?epostagonderildi=${sent ? "1" : "0"}`);
}

export async function removeComplaint(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.complaint.update({ where: { id }, data: { status: "REMOVED" } });
  await log(a.id, "REMOVE", "Complaint", id, String(fd.get("note") || ""));
  back(fd);
}

export async function editComplaint(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const title = String(fd.get("title") || "").trim();
  const body = String(fd.get("body") || "").trim();
  const categoryId = String(fd.get("categoryId") || "");
  if (title.length < 5 || title.length > 120 || body.length < 20 || body.length > 5000) redirect(`/admin/sikayet/${id}?hata=1`);
  if (!(await db.category.findUnique({ where: { id: categoryId } }))) redirect(`/admin/sikayet/${id}?hata=1`);
  const existing = await db.complaint.findUnique({ where: { id }, select: { piiMasked: true } });
  if (!existing) redirect("/admin");
  // Yönetici düzenlemesinde de telefon, e-posta, IBAN ve benzeri kişisel veriler maskelenir.
  const safeTitle = maskPII(title);
  const safeBody = maskPII(body);
  await db.complaint.update({
    where: { id },
    data: {
      title: safeTitle.text,
      body: safeBody.text,
      piiMasked: !!existing.piiMasked || safeTitle.masked || safeBody.masked,
      categoryId,
      searchText: normalizeTr(`${safeTitle.text} ${safeBody.text}`),
    },
  });
  await log(a.id, "EDIT", "Complaint", id);
  revalidatePath("/", "layout");
  redirect(`/admin/sikayet/${id}?kaydedildi=1`);
}

export async function closeReport(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.report.update({ where: { id }, data: { status: "DONE" } });
  await log(a.id, "CLOSE_REPORT", "Report", id);
  back(fd);
}

export async function approveClaim(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const claim = await db.claimRequest.findUniqueOrThrow({ where: { id }, include: { company: true, user: true } });
  // D1 etkileşimli transaction desteklemez; adımlar sırayla çalışır (her biri tek başına idempotent).
  await db.company.update({ where: { id: claim.companyId }, data: { claimed: true } });
  await db.user.update({ where: { id: claim.userId }, data: { companyId: claim.companyId } });
  await db.claimRequest.update({ where: { id }, data: { status: "APPROVED" } });
  await db.claimRequest.updateMany({ where: { companyId: claim.companyId, status: "PENDING", NOT: { id } }, data: { status: "REJECTED" } });
  await log(a.id, "APPROVE_CLAIM", "ClaimRequest", id, claim.company.name);
  await sendMail(claim.user.email, `${SITE_NAME} - Firma hesabınız onaylandı`, `${claim.company.name} sayfası artık hesabınıza bağlı. Şikayetlere firma olarak cevap verebilirsiniz.`);
  back(fd);
}

export async function rejectClaim(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.claimRequest.update({ where: { id }, data: { status: "REJECTED" } });
  await log(a.id, "REJECT_CLAIM", "ClaimRequest", id);
  back(fd);
}

export async function decideRemoval(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const decision = String(fd.get("decision"));
  const note = String(fd.get("note") || "").slice(0, 1000) || null;
  const r = await db.removalRequest.update({
    where: { id },
    data: { status: decision === "accept" ? "ACCEPTED" : "REJECTED", adminNote: note },
  });
  if (decision === "accept" && r.complaintId) {
    await db.complaint.update({ where: { id: r.complaintId }, data: { status: "REMOVED" } });
  }
  await log(a.id, decision === "accept" ? "ACCEPT_REMOVAL" : "REJECT_REMOVAL", "RemovalRequest", id, note ?? undefined);
  await sendMail(r.email, `${SITE_NAME} - İçerik kaldırma talebiniz`, decision === "accept" ? "Talebiniz kabul edildi, içerik yayından kaldırıldı." : `Talebiniz reddedildi.${note ? " Açıklama: " + note : ""}`);
  back(fd);
}

// Yönetici: bir eki (fotoğraf/video) kalıcı olarak siler (R2 nesnesi + veritabanı kaydı).
export async function deleteAttachment(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const att = await db.attachment.findUnique({ where: { id } });
  if (att) {
    await deleteUpload(att.name);
    await db.attachment.delete({ where: { id } });
    await log(a.id, "DELETE_ATTACHMENT", "Attachment", id, `${att.kind} ${att.name}`);
  }
  back(fd);
}

// ---------- İletişim mesajları, yorumlar, firma e-postası ----------
export async function closeContact(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.contactMessage.update({ where: { id }, data: { status: "DONE" } });
  await log(a.id, "CLOSE_CONTACT", "ContactMessage", id);
  back(fd);
}

export async function approveComment(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const prev = await db.comment.findUnique({ where: { id }, select: { status: true } });
  const cm = await db.comment.update({ where: { id }, data: { status: "APPROVED", approvedAt: new Date() }, include: { complaint: { select: { id: true, title: true, userId: true } } } });
  await log(a.id, "APPROVE_COMMENT", "Comment", id);
  // Şikayet sahibine bildirim (kendi yorumu ise gerek yok)
  if (prev && prev.status !== "APPROVED" && cm.complaint.userId !== cm.userId) {
    await notifyUser(cm.complaint.userId, { type: "COMMENT_APPROVED", title: "Şikayetinize yorum yapıldı", body: `"${cm.complaint.title}" başlıklı şikayetinize yeni bir yorum yapıldı.`, link: `/sikayet/${cm.complaint.id}#yorumlar` });
  }
  back(fd);
}

export async function rejectComment(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.comment.update({ where: { id }, data: { status: "REJECTED" } });
  await log(a.id, "REJECT_COMMENT", "Comment", id);
  back(fd);
}

export async function closeCommentReport(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  await db.commentReport.update({ where: { id }, data: { status: "DONE" } });
  await log(a.id, "CLOSE_COMMENT_REPORT", "CommentReport", id);
  back(fd);
}

const emailSchema = z.string().trim().toLowerCase().email().max(120);

/** Admin: firmanın iletişim e-postasını ayarlar / siler. */
export async function setCompanyContactEmailAdmin(fd: FormData) {
  const a = await requireAdmin();
  const companyId = String(fd.get("companyId"));
  const raw = String(fd.get("contactEmail") || "").trim();
  const parsed = raw ? emailSchema.safeParse(raw) : null;
  const toRaw = String(fd.get("back") || "/admin");
  const to = toRaw.startsWith("/admin") ? toRaw : "/admin";
  if (parsed && !parsed.success) redirect(`${to}${to.includes("?") ? "&" : "?"}epostahata=1`);
  await db.company.update({ where: { id: companyId }, data: { contactEmail: parsed?.success ? parsed.data : null } });
  await log(a.id, "SET_COMPANY_EMAIL", "Company", companyId);
  revalidatePath("/", "layout");
  redirect(`${to}${to.includes("?") ? "&" : "?"}epostakaydedildi=1`);
}

// ---------- Toplu duyuru ----------
export async function sendAnnouncementAction(fd: FormData) {
  const a = await requireAdmin();
  const title = sanitizePlain(String(fd.get("title") || ""), ANNOUNCE_TITLE_MAX);
  const body = sanitizePlain(String(fd.get("body") || ""), ANNOUNCE_BODY_MAX);
  const audience = String(fd.get("audience") || "ALL");
  const fail = (m: string) => redirect(`/admin?sekme=duyuru&hata=${encodeURIComponent(m)}`);
  if (title.length < 3) fail("Başlık en az 3 karakter olmalı.");
  if (body.length < 5) fail("Mesaj en az 5 karakter olmalı.");
  if (!isAudience(audience)) fail("Geçersiz alıcı grubu.");
  if (fd.get("onay") !== "on") fail("Göndermeden önce onay kutusunu işaretleyin.");
  // Çift tıklama / yeniden gönderim koruması: aynı başlık+metin 10 dakika içinde ikinci kez gönderilmez.
  const dup = await db.announcement.findFirst({ where: { title, body, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } } });
  if (dup) fail("Bu duyuru az önce gönderildi (tekrar gönderim engellendi).");
  const r = await sendAnnouncement({ adminId: a.id, title, body, audience: audience as Audience });
  await log(a.id, "ANNOUNCE", "Announcement", r.id, `${audience} · ${r.recipients} alıcı · e-posta: ${r.emailStatus}`);
  redirect(`/admin?sekme=duyuru&gonderildi=${r.recipients}`);
}


/** Yalnızca açıkça kurgu olarak etiketlenmiş demo kayıtlarını idempotent biçimde içe aktarır. */
export async function importAndApproveSampleComplaints(fd: FormData) {
  const admin = await requireAdmin();
  if (fd.get("confirm") !== "yes") redirect("/admin?sekme=ornekler&hata=onay");

  const records = samplePack.records;
  const categoryMap: Record<string, string> = { "giyim-ayakkabi": "giyim" };
  const slugs = [...new Set(records.map((r) => categoryMap[r.categorySlug] ?? r.categorySlug))];
  const categories = await db.category.findMany({ where: { slug: { in: slugs } } });
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
  if (slugs.some((slug) => !categoryBySlug.has(slug))) {
    redirect("/admin?sekme=ornekler&hata=kategori");
  }

  const categoryNames = new Map(categories.map((c) => [c.slug, c.name]));
  const companyRows = slugs.map((slug) => {
    const name = "Örnek " + categoryNames.get(slug) + " İşletmesi";
    return { id: "sample-company-" + slug.replace(/[^a-z0-9]/gi, ""), name, nameNorm: normalizeTr(name), slug: "ornek-demo-" + slug, claimed: false, description: "Yalnızca kurgu örnek içerikleri göstermek için oluşturulmuş demo firma kaydıdır." };
  });
  const existingCompanies = await db.company.findMany({ where: { slug: { in: companyRows.map((c) => c.slug) } }, select: { slug: true } });
  const existingCompanySlugs = new Set(existingCompanies.map((c) => c.slug));
  const missingCompanies = companyRows.filter((c) => !existingCompanySlugs.has(c.slug));
  if (missingCompanies.length) await db.company.createMany({ data: missingCompanies });
  const companies = await db.company.findMany({ where: { slug: { in: companyRows.map((c) => c.slug) } } });
  const companyBySlug = new Map(companies.map((c) => [c.slug.replace("ornek-demo-", ""), c]));

  const anonymousUser = { id: "sample-user-anonymous", email: "sample-anonymous@ornek.ifsasikayetvar.invalid", passwordHash: "!DISABLED_SAMPLE_ACCOUNT!", name: "Örnek Kullanıcı", role: "USER" };
  const existingSampleUser = await db.user.findUnique({ where: { id: anonymousUser.id }, select: { id: true } });
  if (!existingSampleUser) await db.user.create({ data: anonymousUser });

  const now = new Date();
  const until = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const existingComplaints = await db.complaint.findMany({ where: { isSample: true }, select: { id: true } });
  const existingComplaintIds = new Set(existingComplaints.map((c) => c.id));
  const missingRecords = records.filter((r) => !existingComplaintIds.has(r.id));
  const toComplaint = (r: (typeof records)[number]) => {
    const categorySlug = categoryMap[r.categorySlug] ?? r.categorySlug;
    const category = categoryBySlug.get(categorySlug)!;
    const company = companyBySlug.get(categorySlug)!;
    const anonymous = r.authorType === "ANONYMOUS";
    return {
      id: r.id, title: r.title, body: r.body, searchText: normalizeTr(r.title + " " + r.body),
      status: "APPROVED", approvedAt: now, createdAt: now, updatedAt: now,
      ip: "0.0.0.0", userAgent: "clearly-labeled-sample-content",
      views: 0, meTooCount: 0, resolved: false, anonymous, isSample: true, guestName: anonymous ? null : r.displayAuthor,
      promotionUntil: until, userId: anonymousUser.id,
      companyId: company.id, categoryId: category.id,
    };
  };
  // D1 tek sorgudaki bağlama parametresi sınırına takılmamak için küçük partiler.
  const chunks: (typeof missingRecords)[] = [];
  for (let i = 0; i < missingRecords.length; i += 4) chunks.push(missingRecords.slice(i, i + 4));
  let importedCount = 0;
  for (let i = 0; i < chunks.length; i += 10) {
    const inserted = await Promise.all(chunks.slice(i, i + 10).map((chunk) => db.complaint.createMany({ data: chunk.map(toComplaint) })));
    importedCount += inserted.reduce((sum, item) => sum + item.count, 0);
  }
  const result = { count: importedCount };
  await log(admin.id, "IMPORT_APPROVED_SAMPLE_COMPLAINTS", "Complaint", "SAMPLE_PACK_300", result.count + " kurgu örnek içerik içe aktarıldı; gerçek kullanıcı deneyimi değildir.");
  revalidatePath("/", "layout");
  redirect("/admin?sekme=ornekler&mesaj=" + result.count);
}


/** Admin çözüm durumu: yalnızca gerçek kayıtlar için. */
export async function setComplaintResolvedAdmin(fd: FormData) {
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const next = String(fd.get("resolved") || "") === "true";
  const complaint = await db.complaint.findUnique({ where: { id }, select: { id: true, isSample: true, resolved: true, resolvedAt: true } });
  if (!complaint) redirect("/admin?sekme=tumu&hata=sikayet-bulunamadi");
  if (complaint.isSample) redirect("/admin/sikayet/" + id + "?hata=ornek-cozum");
  // Nabız akışındaki çözüm süresi resolvedAt üzerinden hesaplanır. Aynı duruma tekrar basmak tarihi sıfırlamaz.
  // If a legacy resolved record is missing its timestamp, recover the original event
  // from the moderation audit log instead of inventing a new resolution date.
  const resolutionEvent = next && complaint.resolved && !complaint.resolvedAt
    ? await db.moderationLog.findFirst({
        where: { action: "MARK_COMPLAINT_RESOLVED", targetType: "Complaint", targetId: id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      })
    : null;
  const needsUpdate = next
    ? !complaint.resolved || !complaint.resolvedAt
    : complaint.resolved || !!complaint.resolvedAt;
  if (needsUpdate) {
    await db.complaint.update({
      where: { id },
      data: { resolved: next, resolvedAt: next ? (complaint.resolvedAt ?? resolutionEvent?.createdAt ?? new Date()) : null },
    });
    await log(admin.id, next ? "MARK_COMPLAINT_RESOLVED" : "MARK_COMPLAINT_UNRESOLVED", "Complaint", id);
  }
  revalidatePath("/", "layout");
  redirect("/admin/sikayet/" + id + (next ? "?cozuldu=1" : "?cozulmedi=1"));
}

/** Admin: şikâyet sahibine panelden bilgilendirme e-postası gönderir. */
export async function sendComplaintEmailAdmin(fd: FormData) {
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const subject = sanitizePlain(String(fd.get("subject") || ""), 120);
  const message = sanitizePlain(String(fd.get("message") || ""), 4000);
  const complaint = await db.complaint.findUnique({ where: { id }, select: { id: true, title: true, isSample: true, guestSubmission: true, guestEmail: true, guestName: true, user: { select: { email: true, name: true } } } });
  if (!complaint) redirect("/admin?sekme=tumu&hata=sikayet-bulunamadi");
  if (complaint.isSample) redirect("/admin/sikayet/" + id + "?epostahata=ornek");
  const to = complaint.guestSubmission ? complaint.guestEmail : complaint.user.email;
  if (!to) redirect("/admin/sikayet/" + id + "?epostahata=adres");
  if (subject.length < 3 || message.length < 5) redirect("/admin/sikayet/" + id + "?epostahata=metin");
  if (!mailEnabled()) redirect("/admin/sikayet/" + id + "?epostahata=kapali");
  const greeting = complaint.guestSubmission ? (complaint.guestName || "Merhaba") : (complaint.user.name || "Merhaba");
  const sent = await sendMail(to, subject, "Merhaba " + greeting + ",\n\n" + message + "\n\nİlgili şikâyet: " + appUrl() + "/sikayet/" + id);
  if (!sent) redirect("/admin/sikayet/" + id + "?epostahata=gonderilemedi");
  await log(admin.id, "SEND_COMPLAINT_EMAIL", "Complaint", id, "Alıcı: " + to + " · Konu: " + subject);
  redirect("/admin/sikayet/" + id + "?epostagonderildi=1");
}
