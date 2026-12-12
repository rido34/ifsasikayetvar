"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, requireUser } from "@/lib/session";
import { clientInfo } from "@/lib/request";
import { maskPII } from "@/lib/pii";
import { slugify } from "@/lib/util";
import { normalizeTr } from "@/lib/search";
import { checkRate } from "@/lib/ratelimit";
import { MAX_VIDEOS, photoLimit } from "@/lib/media";
import { isVerified } from "@/lib/verified";
import { uploadsEnabled } from "@/lib/storage";
import { sendMail } from "@/lib/mail";
import { canInteract } from "@/lib/access";
import { verifyTurnstile } from "@/lib/turnstile";
import { notifyUser } from "@/lib/notify";
import { attachClaimDocs, guestUploadOwnerId } from "@/lib/rawdb";
import { checkClaimDomain } from "@/lib/domain";
import { canInteractWithComplaint } from "@/lib/sample-content";
import { adminNotifyEmail, REMOVAL_REASONS, REPORT_REASONS, SITE_NAME } from "@/config/site";
import type { FormState } from "./auth";

function isBlockedCompanyName(name: string): boolean {\n  const normalized = normalizeTr(name).toLowerCase();\n  const urlLike = /(?:https?:\\/\\/|www\\.|[a-z0-9-]+\\.(?:com|net|org|biz|info|xyz|bet|casino|co|io)(?:\\/|$))/i.test(name) || /[/:]/.test(name);\n  const gambling = /(?:^|[^a-z0-9])(bahis|bahse|bet|casino|kumar|slot|iddaa|poker|rulet|mobilbahis|betting|gambling)(?:[^a-z0-9]|[0-9]|$)/i.test(normalized);\n  return urlLike || gambling;\n}\n\nexport async function uniqueCompanySlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await db.company.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;
  return slug;
}

const complaintSchema = z.object({
  title: z.string().trim().min(10, "Başlık en az 10 karakter olmalı").max(120, "Başlık en fazla 120 karakter olabilir"),
  body: z.string().trim().min(50, "Açıklama en az 50 karakter olmalı").max(5000, "Açıklama en fazla 5000 karakter olabilir"),
  categoryId: z.string().min(1, "Kategori seçin"),
  companyId: z.string().optional(),
  newCompany: z.string().trim().max(80).optional(),
  guestName: z.string().trim().max(60).optional(),
  guestEmail: z.preprocess((v) => typeof v === "string" && !v.trim() ? undefined : v, z.string().trim().email("Geçerli bir e-posta girin").max(120).optional()),
  terms: z.literal("on", { message: "Kuralları onaylamalısınız" }),
});

async function guestSubmissionUserId(): Promise<string> {
  const email = "guest-submissions@guest.ifsasikayetvar.invalid";
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;
  // Bu teknik hesapla oturum açılması engellenir; verifyPassword "disabled" önekini reddeder.
  const passwordHash = "disabled$guest-system";
  try {
    const created = await db.user.create({ data: { email, name: "Üyeliksiz Gönderimler", passwordHash }, select: { id: true } });
    return created.id;
  } catch (error) {
    const raced = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (raced) return raced.id;
    throw error;
  }
}



export async function createComplaint(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (user && !canInteract(user)) return { error: "Şikayet yazmadan önce e-posta adresinizi doğrulamalısınız." };
  const { ip: rlIp } = await clientInfo();
  const limited = user
    ? (await checkRate("complaint", "u:" + user.id)) || (await checkRate("complaint", "ip:" + rlIp))
    : await checkRate("complaint", "ip:" + rlIp);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, rlIp);
  if (bot) return { error: bot };
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = complaintSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!user && !d.guestEmail) return { error: "Üyeliksiz şikâyet göndermek için e-posta adresi zorunludur." };

  if (!(await db.category.findUnique({ where: { id: d.categoryId } }))) return { error: "Geçersiz kategori." };

  let companyId = d.companyId || "";
  let guestCompanyName: string | null = null;
  if (companyId) {
    if (!(await db.company.findUnique({ where: { id: companyId } }))) return { error: "Firma bulunamadı." };
  } else {
    const name = d.newCompany || "";
    if (name.length < 2) return { error: "Bir firma seçin veya yeni firma adını yazın." };\n    if (isBlockedCompanyName(name)) return { error: "Firma adı URL, bahis veya kumar sitesi ifadesi içeremez." };
    const existing = await db.company.findFirst({ where: { nameNorm: normalizeTr(name) } });
    if (!existing && !user) {
      guestCompanyName = name;
      const placeholder = await db.company.findUnique({ where: { slug: "misafir-firma-onay-bekliyor" } });
      companyId = placeholder?.id ?? (await db.company.create({ data: { name: "Onay Bekleyen Firma Başvuruları", nameNorm: "onay bekleyen firma basvurulari", slug: "misafir-firma-onay-bekliyor" } })).id;
    } else {
      companyId = existing ? existing.id : (await db.company.create({ data: { name, nameNorm: normalizeTr(name), slug: await uniqueCompanySlug(name) } })).id;
    }
  }

  // Üye ekleri hesap kimliğine, misafir ekleri IP'ye bağlı anonim bir sahip kimliğine bağlanır.
  const submittedAttachments = fd.getAll("attachment").some((v) => typeof v === "string" && v.length > 0);
  const { ip, userAgent } = await clientInfo();
  const uploadOwnerId = user ? user.id : await guestUploadOwnerId(ip);
  const attIds = uploadsEnabled() ? [...new Set(fd.getAll("attachment").filter((v): v is string => typeof v === "string" && v.length > 0))] : [];
  let atts: { id: string; kind: string }[] = [];
  if (submittedAttachments && !uploadsEnabled()) return { error: "Dosya yükleme şu an kapalı." };
  if (attIds.length) {
    const maxPhotos = user ? photoLimit(isVerified(user.verifiedUntil)) : 5;
    if (attIds.length > maxPhotos + MAX_VIDEOS) return { error: "En fazla " + maxPhotos + " fotoğraf ve 1 video ekleyebilirsiniz." };
    atts = await db.attachment.findMany({ where: { id: { in: attIds }, userId: uploadOwnerId, complaintId: null }, select: { id: true, kind: true } });
    if (atts.length !== attIds.length) return { error: "Eklenen dosyalardan biri bulunamadı veya bu gönderime ait değil. Lütfen dosyaları yeniden ekleyin." };
    if (atts.filter((x) => x.kind === "PHOTO").length > maxPhotos || atts.filter((x) => x.kind === "VIDEO").length > MAX_VIDEOS)
      return { error: "En fazla " + maxPhotos + " fotoğraf ve 1 video ekleyebilirsiniz." };
  }

  const t = maskPII(d.title);
  const b = maskPII(d.body);
  const ownerId = user ? user.id : await guestSubmissionUserId();
  const c = await db.complaint.create({
    data: {
      title: t.text,
      body: b.text,
      searchText: normalizeTr(t.text + " " + b.text),
      piiMasked: t.masked || b.masked,
      categoryId: d.categoryId,
      companyId,
      userId: ownerId,
      anonymous: !user || fd.get("anonymous") === "on",
      guestSubmission: !user,
      guestName: !user ? d.guestName || null : null,
      guestEmail: !user ? d.guestEmail || null : null,
      guestCompanyName: !user ? guestCompanyName : null,
      ip,
      userAgent,
    },
  });
  if (atts.length) await db.attachment.updateMany({ where: { id: { in: atts.map((x) => x.id) }, userId: uploadOwnerId, complaintId: null }, data: { complaintId: c.id } });
  await sendMail(adminNotifyEmail(), SITE_NAME + " - Onay bekleyen yeni şikayet", 'Yeni şikayet: "' + c.title + '" (' + c.id + ')' + (c.guestSubmission ? " · Üyeliksiz gönderim" : ""));
  if (!user) return { ok: "Şikayetiniz yönetici incelemesine gönderildi. Referans no: " + c.id.slice(-8).toUpperCase() + ". Onaylanmadan sitede yayınlanmayacak." };
  redirect("/profil?yeni=" + c.id);
}

export async function reportComplaint(_: FormState, fd: FormData): Promise<FormState> {
  const complaintId = String(fd.get("complaintId") || "");
  const reason = String(fd.get("reason") || "");
  const details = String(fd.get("details") || "").slice(0, 1000);
  if (!REPORT_REASONS.includes(reason)) return { error: "Bir bildirim sebebi seçin." };
  const reportTarget = await db.complaint.findUnique({ where: { id: complaintId }, select: { id: true, isSample: true } });
  if (!reportTarget || !canInteractWithComplaint(reportTarget.isSample)) return { error: "Şikayet bulunamadı." };
  const user = await currentUser();
  const { ip } = await clientInfo();
  const limitedR = await checkRate("report", `ip:${ip}`);
  if (limitedR) return { error: limitedR };
  await db.report.create({ data: { complaintId, reason, details: details || null, ip, reporterId: user?.id } });
  return { ok: "Bildiriminiz alındı. Moderatörlerimiz inceleyecek." };
}

export async function addReply(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Cevap yazmak için giriş yapmalısınız." };
  if (!canInteract(user)) return { error: "Cevap yazmadan önce e-posta adresinizi doğrulamalısınız." };
  const complaintId = String(fd.get("complaintId") || "");
  const bodyRaw = String(fd.get("body") || "").trim();
  if (bodyRaw.length < 5) return { error: "Cevap en az 5 karakter olmalı." };
  if (bodyRaw.length > 3000) return { error: "Cevap en fazla 3000 karakter olabilir." };
  const c = await db.complaint.findUnique({ where: { id: complaintId } });
  if (!c || c.status !== "APPROVED" || !canInteractWithComplaint(c.isSample)) return { error: "Şikayet bulunamadı." };
  const isOwner = c.userId === user.id;
  const isCompany = !!user.companyId && user.companyId === c.companyId;
  if (!isOwner && !isCompany) return { error: "Bu şikayete yalnızca şikayet sahibi ve firma yetkilisi cevap yazabilir." };
  const { ip } = await clientInfo();
  await db.reply.create({
    data: { complaintId, body: maskPII(bodyRaw).text, isCompany, companyId: isCompany ? c.companyId : null, userId: user.id, ip },
  });
  if (isCompany && !isOwner) {
    await notifyUser(c.userId, { type: "COMPANY_REPLY", title: "Firma şikayetinize cevap verdi", body: `"${c.title}" başlıklı şikayetinize firma cevap yazdı.`, link: `/sikayet/${c.id}` });
  }
  revalidatePath(`/sikayet/${complaintId}`);
  return { ok: "Cevabınız yayınlandı." };
}

export async function markResolved(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  const complaintId = String(fd.get("complaintId") || "");
  const rating = Number(fd.get("rating"));
  const c = await db.complaint.findUnique({ where: { id: complaintId } });
  if (!user || !c || !canInteractWithComplaint(c.isSample) || c.userId !== user.id) return { error: "Bu işlemi yalnızca gerçek şikayet sahibi yapabilir." };
  if (!(rating >= 1 && rating <= 5)) return { error: "Firmanın cevabını 1-5 arası puanlayın." };
  await db.complaint.update({ where: { id: complaintId }, data: { resolved: true, resolvedAt: new Date(), rating } });
  revalidatePath(`/sikayet/${complaintId}`);
  return { ok: "Şikayetiniz çözüldü olarak işaretlendi. Teşekkürler!" };
}

const claimSchema = z.object({
  companyId: z.string().min(1),
  contactName: z.string().trim().min(3, "Yetkili adını yazın").max(80),
  position: z.string().trim().min(2, "Görevinizi yazın").max(80),
  phone: z.string().trim().min(10, "Geçerli bir telefon yazın").max(20),
  workEmail: z.string().trim().email("Geçerli bir kurumsal e-posta yazın"),
  note: z.string().trim().max(1000).optional(),
});

export async function claimCompany(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = claimSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const limitedC = await checkRate("claim", `u:${user.id}`);
  if (limitedC) return { error: limitedC };
  const company = await db.company.findUnique({ where: { id: parsed.data.companyId } });
  if (!company) return { error: "Firma bulunamadı." };
  if (company.claimed) return { error: "Bu firma sayfası zaten sahiplenilmiş." };
  if (user.companyId) return { error: "Hesabınız zaten bir firmaya bağlı." };
  const pending = await db.claimRequest.findFirst({ where: { companyId: company.id, userId: user.id, status: "PENDING" } });
  if (pending) return { error: "Bu firma için zaten bekleyen bir başvurunuz var." };
  const created = await db.claimRequest.create({ data: { ...parsed.data, note: parsed.data.note || null, userId: user.id } });
  // Önceden (gizli) yüklenmiş belgeleri başvuruya bağla; yalnızca bu kullanıcının, bağlanmamış belgeleri
  const docCount = await attachClaimDocs(user.id, created.id, fd.getAll("doc").map(String));
  const dc = checkClaimDomain(parsed.data.workEmail, company.website);
  const domainNote = dc.status === "match" ? "E-posta alan adı firma sitesiyle EŞLEŞİYOR" : dc.status === "mismatch" ? "UYARI: e-posta alan adı firma sitesiyle eşleşmiyor" : dc.status === "free" ? "UYARI: ücretsiz e-posta sağlayıcısı" : "firma sitesi/e-posta karşılaştırılamadı";
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - Yeni firma sahiplenme başvurusu`, `${company.name} için ${parsed.data.contactName}. Belge: ${docCount}. ${domainNote}.`);
  return { ok: "Başvurunuz alındı. Yönetici onayından sonra firma hesabınız aktif olacak." };
}

const removalSchema = z.object({
  name: z.string().trim().min(3, "Ad soyad yazın").max(100),
  email: z.string().trim().email("Geçerli bir e-posta yazın"),
  phone: z.string().trim().max(20).optional(),
  complaintUrl: z.string().trim().min(5, "İlgili şikayetin linkini yazın").max(300),
  reason: z.string(),
  details: z.string().trim().min(30, "Talebinizi en az 30 karakterle açıklayın").max(5000),
  consent: z.literal("on", { message: "Beyanınızın doğruluğunu onaylamalısınız" }),
});

export async function createRemovalRequest(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = removalSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!REMOVAL_REASONS.includes(d.reason)) return { error: "Bir talep sebebi seçin." };
  const m = d.complaintUrl.match(/sikayet\/([a-z0-9]+)/i);
  const complaint = m ? await db.complaint.findUnique({ where: { id: m[1] } }) : null;
  const { ip } = await clientInfo();
  const limitedD = await checkRate("removal", `ip:${ip}`);
  if (limitedD) return { error: limitedD };
  const r = await db.removalRequest.create({
    data: {
      name: d.name, email: d.email, phone: d.phone || null, complaintUrl: d.complaintUrl,
      reason: d.reason, details: d.details, ip, complaintId: complaint?.id ?? null,
    },
  });
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - İçerik kaldırma talebi`, `${d.name} <${d.email}>: ${d.complaintUrl}\n${d.reason}\n\n${d.details}\n(Talep no: ${r.id})`);
  return { ok: `Talebiniz alındı (Talep no: ${r.id.slice(-8).toUpperCase()}). En geç 24 saat içinde incelenecektir.` };
}
