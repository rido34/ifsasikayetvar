"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser, requireAdmin, requireUser } from "@/lib/session";
import { checkRate } from "@/lib/ratelimit";
import { maskPII } from "@/lib/pii";
import { canInteract } from "@/lib/access";
import { notifyUser } from "@/lib/notify";
import { BLUETICK_DAYS, FEATURE_DAYS, REMINDERS_PER_MONTH, REMINDER_GAP_HOURS, canFeatureThisMonth, extendVerified, isRingColor, isVerified, monthStartTR, normalizeOrderNo, nextMonthStartTR, parsePriceTl, validShopierUrl } from "@/lib/verified";
import { PRICE_KEY, SHOPIER_KEY, badgeStats, setSetting } from "@/lib/verified-server";
import { SHOWCASE_MAX, earnedBadges } from "@/lib/badges";
import { notifyCompanyMembers } from "@/lib/notify";
import { sendMail } from "@/lib/mail";
import { SITE_NAME, adminNotifyEmail } from "@/config/site";
import { activeTier, tierRank } from "@/lib/plans";
import type { FormState } from "./auth";

const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(d);

// ---------- Üye: "Ödemeyi yaptım" ----------
export async function submitBlueTickRequest(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Başvuru için giriş yapmalısınız." };
  if (!canInteract(user)) return { error: "Önce e-posta adresinizi doğrulamalısınız." };
  if (user.role === "ADMIN") return { error: "Yönetici hesapları için mavi tik gerekmez." };
  const orderNo = normalizeOrderNo(String(fd.get("orderNo") || ""));
  const payerName = String(fd.get("payerName") || "").trim().replace(/\s+/g, " ");
  const note = String(fd.get("note") || "").trim().slice(0, 300);
  if (!orderNo) return { error: "Shopier sipariş numarasını yazın (4–40 karakter; harf, rakam, - _ / .)." };
  if (payerName.length < 2 || payerName.length > 80) return { error: "Ödemede kullandığınız adı yazın." };
  const limited = await checkRate("blueTick", `u:${user.id}`);
  if (limited) return { error: limited };
  if (await db.blueTickRequest.findFirst({ where: { userId: user.id, status: "PENDING" } })) return { error: "Bekleyen bir başvurunuz zaten var. Sonuçlanınca bildirim alacaksınız." };
  if (await db.blueTickRequest.findFirst({ where: { orderNo, status: { not: "REJECTED" } } })) return { error: "Bu sipariş numarası daha önce kullanılmış. Numarayı kontrol edin." };
  try {
    await db.blueTickRequest.create({ data: { userId: user.id, orderNo, payerName, note: note ? maskPII(note).text : null } });
  } catch {
    return { error: "Bu sipariş numarası daha önce kullanılmış. Numarayı kontrol edin." };
  }
  revalidatePath("/mavi-tik");
  return { ok: "Başvurun alındı. Ödemeyi kontrol edip onayladığımızda mavi tikin açılacak ve sana bildirim gidecek." };
}

// ---------- Yönetici ----------
async function log(adminId: string, action: string, targetType: string, targetId: string, note?: string) {
  await db.moderationLog.create({ data: { adminId, action, targetType, targetId, note } });
}
function back(fd: FormData, extra = "") {
  revalidatePath("/", "layout");
  const to = String(fd.get("back") || "/admin?sekme=mavitik");
  const base = to.startsWith("/admin") ? to : "/admin?sekme=mavitik";
  redirect(extra ? `${base}${base.includes("?") ? "&" : "?"}${extra}` : base);
}

export async function saveShopierUrl(fd: FormData) {
  const a = await requireAdmin();
  const raw = String(fd.get("url") || "").trim();
  if (!raw) {
    await setSetting(SHOPIER_KEY, null);
    await log(a.id, "BLUETICK_URL", "Setting", SHOPIER_KEY, "silindi");
    return back(fd, "mesaj=" + encodeURIComponent("Shopier bağlantısı kaldırıldı; satın al düğmesi 'Yakında' gösterecek."));
  }
  const url = validShopierUrl(raw);
  if (!url) return back(fd, "hata=" + encodeURIComponent("Geçerli bir Shopier bağlantısı girin (https://www.shopier.com/… biçiminde)."));
  await setSetting(SHOPIER_KEY, url);
  await log(a.id, "BLUETICK_URL", "Setting", SHOPIER_KEY, url);
  back(fd, "mesaj=" + encodeURIComponent("Shopier bağlantısı kaydedildi."));
}

async function grant(userId: string, days: number) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { verifiedUntil: true } });
  const until = extendVerified(u.verifiedUntil, days);
  await db.user.update({ where: { id: userId }, data: { verifiedUntil: until } });
  return until;
}

export async function approveBlueTick(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const req = await db.blueTickRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return back(fd);
  // Önce durumu kapat (çift tıklamada iki kez uzatma olmasın), sonra süreyi uzat.
  const r = await db.blueTickRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED", decidedById: a.id, decidedAt: new Date() } });
  if (r.count !== 1) return back(fd);
  const until = await grant(req.userId, BLUETICK_DAYS);
  await log(a.id, "BLUETICK_APPROVE", "BlueTickRequest", id, `${req.orderNo} → ${until.toISOString()}`);
  await notifyUser(req.userId, { type: "BLUETICK_APPROVED", title: "Mavi tikin açıldı 🎉", body: `Doğrulanmış üye (mavi tik) başvurun onaylandı. Mavi tikin ${fmtDate(until)} tarihine kadar geçerli. Abonelik otomatik yenilenmez.`, link: "/profil" });
  back(fd);
}

export async function rejectBlueTick(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const reason = String(fd.get("reason") || "").trim().slice(0, 300) || "Ödeme doğrulanamadı.";
  const req = await db.blueTickRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return back(fd);
  const r = await db.blueTickRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", rejectReason: reason, decidedById: a.id, decidedAt: new Date() } });
  if (r.count !== 1) return back(fd);
  await log(a.id, "BLUETICK_REJECT", "BlueTickRequest", id, reason);
  await notifyUser(req.userId, { type: "BLUETICK_REJECTED", title: "Mavi tik başvurun onaylanmadı", body: `Sebep: ${reason} Sipariş numarasını kontrol edip yeniden başvurabilirsin.`, link: "/mavi-tik" });
  back(fd);
}

/** Manuel verme/uzatma (e-posta ile). days: 1–365. */
export async function grantBlueTickManual(fd: FormData) {
  const a = await requireAdmin();
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const days = Math.max(1, Math.min(365, Math.floor(Number(fd.get("days")) || BLUETICK_DAYS)));
  const u = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!u) return back(fd, "hata=" + encodeURIComponent("Bu e-posta ile üye bulunamadı."));
  const until = await grant(u.id, days);
  await log(a.id, "BLUETICK_GRANT", "User", u.id, `${days} gün → ${until.toISOString()}`);
  await notifyUser(u.id, { type: "BLUETICK_APPROVED", title: "Mavi tikin açıldı 🎉", body: `Hesabına Doğrulanmış üye (mavi tik) tanımlandı. ${fmtDate(until)} tarihine kadar geçerli.`, link: "/profil" });
  back(fd, "mesaj=" + encodeURIComponent(`Mavi tik verildi (${fmtDate(until)} tarihine kadar).`));
}

export async function revokeBlueTick(fd: FormData) {
  const a = await requireAdmin();
  const userId = String(fd.get("userId"));
  const u = await db.user.findUnique({ where: { id: userId }, select: { verifiedUntil: true } });
  if (u && isVerified(u.verifiedUntil)) {
    await db.user.update({ where: { id: userId }, data: { verifiedUntil: new Date(), verifiedNoticeFor: null } });
    await log(a.id, "BLUETICK_REVOKE", "User", userId);
  }
  back(fd, "mesaj=" + encodeURIComponent("Mavi tik kaldırıldı."));
}

export async function savePrice(fd: FormData) {
  const a = await requireAdmin();
  const n = parsePriceTl(String(fd.get("price") || ""));
  if (n == null) return back(fd, "hata=" + encodeURIComponent("Geçerli bir fiyat girin (1–100000 arası tam sayı, TL)."));
  await setSetting(PRICE_KEY, String(n));
  await log(a.id, "BLUETICK_PRICE", "Setting", PRICE_KEY, `${n} TL`);
  back(fd, "mesaj=" + encodeURIComponent(`Aylık fiyat ${n} TL olarak kaydedildi. Shopier ürününün fiyatını da aynı yapmayı unutmayın.`));
}

// ---------- Öncelikli destek ----------
export async function submitSupportTicket(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Mesaj göndermek için giriş yapmalısınız." };
  const firmPremium = !!user.company && tierRank(activeTier(user.company)) >= 2;
  if (!isVerified(user.verifiedUntil) && !firmPremium) return { error: "Öncelikli destek, aktif mavi tikli (Doğrulanmış üye) hesaplara ve Profesyonel / Kurumsal firma paketlerine açıktır." };
  const subject = String(fd.get("subject") || "").trim().replace(/\s+/g, " ");
  const message = String(fd.get("message") || "").trim();
  if (subject.length < 3 || subject.length > 120) return { error: "Konu 3–120 karakter olmalı." };
  if (message.length < 10 || message.length > 3000) return { error: "Mesaj 10–3000 karakter olmalı." };
  const limited = await checkRate("support", `u:${user.id}`);
  if (limited) return { error: limited };
  const t = await db.supportTicket.create({ data: { userId: user.id, subject: maskPII(subject).text, message: maskPII(message).text, companyId: firmPremium ? user.companyId : null } });
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - Öncelikli destek mesajı`, `${firmPremium ? `Paketli firmadan (${user.company!.name})` : "Doğrulanmış üyeden"} yeni destek mesajı (${t.id}): "${subject}". Yönetim panelinde "Öncelikli destek" sekmesine bakın.`);
  revalidatePath("/destek");
  return { ok: "Mesajın alındı. Öncelikli destek sırasında en üstte görünür; cevap verdiğimizde sana bildirim göndereceğiz." };
}

export async function replySupport(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const reply = String(fd.get("reply") || "").trim().slice(0, 3000);
  const t = await db.supportTicket.findUnique({ where: { id } });
  if (!t || t.status !== "NEW") return back(fd);
  const r = await db.supportTicket.updateMany({ where: { id, status: "NEW" }, data: { status: "DONE", reply: reply || null, repliedAt: new Date(), repliedById: a.id } });
  if (r.count !== 1) return back(fd);
  await log(a.id, "SUPPORT_REPLY", "SupportTicket", id, reply ? "cevaplandı" : "cevapsız kapatıldı");
  if (reply) await notifyUser(t.userId, { type: "SUPPORT_REPLY", title: "Destek mesajına cevap geldi", body: `"${t.subject}" konulu mesajına cevap verildi: ${reply.length > 200 ? reply.slice(0, 200) + "…" : reply}`, link: "/destek" });
  back(fd);
}

// ---------- Öne çıkan şikayet (ayda 1, 3 gün) ----------
function toProfil(kind: "ok" | "err", msg: string): never {
  redirect(`/profil?${kind === "ok" ? "ozellik" : "ozellikHata"}=${encodeURIComponent(msg)}#sikayetlerim`);
}

export async function featureComplaint(fd: FormData) {
  const user = await requireUser("/profil");
  if (!isVerified(user.verifiedUntil)) toProfil("err", "Öne çıkarma, aktif mavi tikli üyelere açıktır.");
  const limited = await checkRate("featureAct", `u:${user.id}`);
  if (limited) toProfil("err", limited);
  const id = String(fd.get("id"));
  const c = await db.complaint.findUnique({ where: { id }, select: { id: true, userId: true, status: true } });
  if (!c || c.userId !== user.id) toProfil("err", "Şikayet bulunamadı.");
  if (c.status !== "APPROVED") toProfil("err", "Yalnızca yayındaki şikayetini öne çıkarabilirsin.");
  const now = new Date();
  // Hak atomik tüketilir: aynı anda iki istek gelse de yalnızca biri geçer.
  const r = await db.user.updateMany({ where: { id: user.id, OR: [{ lastFeaturedAt: null }, { lastFeaturedAt: { lt: monthStartTR(now.getTime()) } }] }, data: { lastFeaturedAt: now } });
  if (r.count !== 1) toProfil("err", `Bu ayki öne çıkarma hakkını kullandın. Yeni hakkın ${fmtDate(nextMonthStartTR(now.getTime()))} tarihinde yenilenir.`);
  await db.complaint.update({ where: { id }, data: { featuredUntil: new Date(now.getTime() + FEATURE_DAYS * 86400000) } });
  revalidatePath("/", "layout");
  toProfil("ok", `Şikayetin ${FEATURE_DAYS} gün boyunca ana sayfada ve listelerde “Öne çıkan” olarak gösterilecek.`);
}

// ---------- Firmaya "cevap bekleniyor" hatırlatması (ayda 3) ----------
export async function remindFirm(fd: FormData) {
  const user = await requireUser("/profil");
  if (!isVerified(user.verifiedUntil)) toProfil("err", "Firma hatırlatması, aktif mavi tikli üyelere açıktır.");
  const limited = await checkRate("featureAct", `u:${user.id}`);
  if (limited) toProfil("err", limited);
  const id = String(fd.get("id"));
  const c = await db.complaint.findUnique({ where: { id }, select: { id: true, title: true, userId: true, status: true, companyId: true, approvedAt: true, resolved: true } });
  if (!c || c.userId !== user.id) toProfil("err", "Şikayet bulunamadı.");
  if (c.status !== "APPROVED") toProfil("err", "Yalnızca yayındaki şikayetler için hatırlatma gönderilebilir.");
  if (c.resolved) toProfil("err", "Bu şikayet çözüldü olarak işaretli.");
  if (await db.reply.findFirst({ where: { complaintId: id, isCompany: true }, select: { id: true } })) toProfil("err", "Firma bu şikayete zaten cevap vermiş.");
  if (!(await db.user.findFirst({ where: { companyId: c.companyId }, select: { id: true } }))) toProfil("err", "Bu firmanın henüz onaylı bir hesabı yok; hatırlatma gönderilemez (hakkın düşmedi).");
  const since = monthStartTR();
  const used = await db.firmReminder.count({ where: { userId: user.id, createdAt: { gte: since } } });
  if (used >= REMINDERS_PER_MONTH) toProfil("err", `Bu ayki ${REMINDERS_PER_MONTH} hatırlatma hakkını kullandın. Hakların ${fmtDate(nextMonthStartTR())} tarihinde yenilenir.`);
  if (await db.firmReminder.findFirst({ where: { complaintId: id, createdAt: { gte: new Date(Date.now() - REMINDER_GAP_HOURS * 3600000) } }, select: { id: true } })) toProfil("err", "Bu şikayet için son 24 saat içinde zaten hatırlatma gönderdin.");
  const rec = await db.firmReminder.create({ data: { complaintId: id, userId: user.id } });
  // Eşzamanlı isteklerde kota aşıldıysa bu kaydı geri al.
  if ((await db.firmReminder.count({ where: { userId: user.id, createdAt: { gte: since } } })) > REMINDERS_PER_MONTH) {
    await db.firmReminder.delete({ where: { id: rec.id } });
    toProfil("err", `Bu ayki ${REMINDERS_PER_MONTH} hatırlatma hakkını kullandın.`);
  }
  const days = Math.max(1, Math.floor((Date.now() - (c.approvedAt ?? new Date()).getTime()) / 86400000));
  // Şikayetçinin kimliği firmaya verilmez; yalnızca şikayetin kendisi (zaten firmaya görünür) anılır. E-posta, notifyUser içinde yalnızca EMAIL_ENABLED açıksa gider.
  await notifyCompanyMembers(c.companyId, { type: "FIRM_REMINDER", title: "Cevap bekleyen şikayet", body: `"${c.title}" başlıklı şikayet ${days} gündür cevap bekliyor. Lütfen şikayete cevap verin.`, link: `/sikayet/${c.id}` });
  revalidatePath("/profil");
  toProfil("ok", `Firmaya “cevap bekleniyor” hatırlatması gönderildi. Bu ay ${REMINDERS_PER_MONTH - used - 1} hakkın kaldı.`);
}

// ---------- Özel profil: avatar halkası + rozet vitrini ----------
export async function updateVerifiedProfile(fd: FormData) {
  const user = await requireUser("/profil");
  if (!isVerified(user.verifiedUntil)) toProfil("err", "Özel profil, aktif mavi tikli üyelere açıktır.");
  const limited = await checkRate("profileExtras", `u:${user.id}`);
  if (limited) toProfil("err", limited);
  const ring = String(fd.get("ringColor") || "");
  const stats = await badgeStats(user.id, user.createdAt, user.verifiedUntil);
  const ok = new Set(earnedBadges(stats).map((b) => b.id));
  const picked = [...new Set(fd.getAll("showcase").map(String))].filter((id) => ok.has(id)).slice(0, SHOWCASE_MAX);
  await db.user.update({ where: { id: user.id }, data: { ringColor: isRingColor(ring) ? ring : null, showcase: picked.length ? picked.join(",") : null } });
  toProfil("ok", "Özel profil ayarların kaydedildi.");
}
