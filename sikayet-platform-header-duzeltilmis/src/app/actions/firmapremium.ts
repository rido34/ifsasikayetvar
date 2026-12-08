"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser, requireAdmin, requireUser } from "@/lib/session";
import { checkRate } from "@/lib/ratelimit";
import { maskPII } from "@/lib/pii";
import { canInteract } from "@/lib/access";
import { notifyCompanyMembers } from "@/lib/notify";
import { sendMail } from "@/lib/mail";
import { SITE_NAME, adminNotifyEmail } from "@/config/site";
import { normalizeOrderNo, parsePriceTl, validShopierUrl } from "@/lib/verified";
import { setSetting } from "@/lib/verified-server";
import { TEMPLATE_MAX, cleanTemplate, extendPremium } from "@/lib/premium";
import { PERIOD_DAYS, YEARLY_MONTHS, activeTier, cleanPlanName, hasTier, parsePeriod, parseTier, planKey, type Period, type Tier } from "@/lib/plans";
import { loadPlans } from "@/lib/plans-server";
import { sendMonthlySummaries } from "@/lib/firm-summary";
import type { FormState } from "./auth";

const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(d);

// ---------- Firma yetkilisi: "Ödemeyi yaptım" ----------
export async function submitFirmPremiumRequest(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Başvuru için giriş yapmalısınız." };
  if (!canInteract(user)) return { error: "Önce e-posta adresinizi doğrulamalısınız." };
  if (!user.companyId || !user.company?.claimed) return { error: "Firma paketleri, onaylı firma hesaplarına açıktır. Önce firma sayfanızı sahiplenin." };
  const tier = parseTier(fd.get("plan"));
  const period = parsePeriod(fd.get("period"));
  if (!tier || !period) return { error: "Paket veya dönem seçimi geçersiz. Paketler sayfasından yeniden seçin." };
  const orderNo = normalizeOrderNo(String(fd.get("orderNo") || ""));
  const payerName = String(fd.get("payerName") || "").trim().replace(/\s+/g, " ");
  const note = String(fd.get("note") || "").trim().slice(0, 300);
  if (!orderNo) return { error: "Shopier sipariş numarasını yazın (4–40 karakter; harf, rakam, - _ / .)." };
  if (payerName.length < 2 || payerName.length > 120) return { error: "Ödemede kullanılan ad / unvanı yazın." };
  const limited = await checkRate("firmPremium", `u:${user.id}`);
  if (limited) return { error: limited };
  if (await db.firmPremiumRequest.findFirst({ where: { companyId: user.companyId, status: "PENDING" } })) return { error: "Firmanız için bekleyen bir başvuru zaten var. Sonuçlanınca bildirim alacaksınız." };
  if (await db.firmPremiumRequest.findFirst({ where: { orderNo, status: { not: "REJECTED" } } })) return { error: "Bu sipariş numarası daha önce kullanılmış. Numarayı kontrol edin." };
  try {
    await db.firmPremiumRequest.create({ data: { companyId: user.companyId, userId: user.id, orderNo, payerName, planTier: tier, period, note: note ? maskPII(note).text : null } });
  } catch {
    return { error: "Bu sipariş numarası daha önce kullanılmış. Numarayı kontrol edin." };
  }
  await sendMail(adminNotifyEmail(), `${SITE_NAME} - Firma paketi başvurusu`, `${user.company.name} için ${tier} / ${period === "YEARLY" ? "yıllık" : "aylık"} firma paketi ödeme bildirimi (sipariş no ${orderNo}). Yönetim panelinde "Firma paketleri" sekmesine bakın.`);
  revalidatePath("/firma-premium");
  return { ok: "Başvurunuz alındı. Ödemeyi kontrol edip onayladığımızda paketiniz açılacak ve firma hesabınıza bildirim gidecek." };
}

// ---------- Cevap şablonları (premium) ----------
function toPanel(kind: "ok" | "err", msg: string): never {
  redirect(`/firma-paneli?${kind === "ok" ? "sablon" : "sablonHata"}=${encodeURIComponent(msg)}#sablonlar`);
}
async function premiumMember() {
  const user = await requireUser("/firma-paneli");
  if (!user.companyId || !user.company) toPanel("err", "Firma hesabı bulunamadı.");
  if (!hasTier(user.company, "PROFESYONEL")) toPanel("err", "Cevap şablonları Profesyonel ve Kurumsal firma paketlerine dahildir.");
  const limited = await checkRate("replyTemplate", `u:${user.id}`);
  if (limited) toPanel("err", limited);
  return { user, companyId: user.companyId };
}
export async function saveReplyTemplate(fd: FormData) {
  const { companyId } = await premiumMember();
  const c = cleanTemplate(String(fd.get("title") || ""), String(fd.get("body") || ""));
  if ("error" in c) toPanel("err", c.error);
  const id = String(fd.get("id") || "");
  if (id) {
    const r = await db.replyTemplate.updateMany({ where: { id, companyId }, data: { title: c.title, body: c.body, updatedAt: new Date() } });
    if (r.count !== 1) toPanel("err", "Şablon bulunamadı.");
    revalidatePath("/firma-paneli");
    toPanel("ok", "Şablon güncellendi.");
  }
  if ((await db.replyTemplate.count({ where: { companyId } })) >= TEMPLATE_MAX) toPanel("err", `En çok ${TEMPLATE_MAX} şablon kaydedebilirsiniz.`);
  await db.replyTemplate.create({ data: { companyId, title: c.title, body: c.body } });
  revalidatePath("/firma-paneli");
  toPanel("ok", "Şablon kaydedildi.");
}
export async function deleteReplyTemplate(fd: FormData) {
  const { companyId } = await premiumMember();
  await db.replyTemplate.deleteMany({ where: { id: String(fd.get("id")), companyId } });
  revalidatePath("/firma-paneli");
  toPanel("ok", "Şablon silindi.");
}

// ---------- Yönetici ----------
async function log(adminId: string, action: string, targetType: string, targetId: string, note?: string) {
  await db.moderationLog.create({ data: { adminId, action, targetType, targetId, note } });
}
function back(fd: FormData, extra = "") {
  revalidatePath("/", "layout");
  const to = String(fd.get("back") || "/admin?sekme=firmapremium");
  const base = to.startsWith("/admin") ? to : "/admin?sekme=firmapremium";
  redirect(extra ? `${base}${base.includes("?") ? "&" : "?"}${extra}` : base);
}
/** Bir paketin adı, aylık/yıllık fiyatı ve Shopier bağlantıları (boş bırakılan alan varsayılana/“Yakında”ya döner). */
export async function savePlanSettings(fd: FormData) {
  const a = await requireAdmin();
  const tier = parseTier(fd.get("tier"));
  if (!tier) return back(fd, "hata=" + encodeURIComponent("Paket bulunamadı."));
  const name = String(fd.get("name") || "").trim();
  if (name && !cleanPlanName(name)) return back(fd, "hata=" + encodeURIComponent("Paket adı 2–30 karakter olmalı."));
  const priceM = String(fd.get("priceM") || "").trim();
  const priceY = String(fd.get("priceY") || "").trim();
  if (priceM && parsePriceTl(priceM) == null) return back(fd, "hata=" + encodeURIComponent("Aylık fiyat geçersiz (1–100000 arası tam sayı, TL)."));
  if (priceY && parsePriceTl(priceY) == null) return back(fd, "hata=" + encodeURIComponent("Yıllık fiyat geçersiz (1–100000 arası tam sayı, TL)."));
  const urls: Record<"urlM" | "urlY", string> = { urlM: "", urlY: "" };
  for (const k of ["urlM", "urlY"] as const) {
    const raw = String(fd.get(k) || "").trim();
    if (raw) {
      const u = validShopierUrl(raw);
      if (!u) return back(fd, "hata=" + encodeURIComponent("Shopier bağlantısı https://www.shopier.com/… biçiminde olmalı."));
      urls[k] = u;
    }
  }
  const put = (f: "name" | "priceM" | "priceY" | "urlM" | "urlY", v: string) => setSetting(planKey(tier, f), v || null);
  await put("name", name);
  await put("priceM", priceM ? String(parsePriceTl(priceM)) : "");
  await put("priceY", priceY ? String(parsePriceTl(priceY)) : "");
  await put("urlM", urls.urlM);
  await put("urlY", urls.urlY);
  await log(a.id, "PLAN_SETTINGS", "Setting", `plan_${tier}`, `${name || "(varsayılan ad)"} · aylık ${priceM || "varsayılan"} · yıllık ${priceY || `${YEARLY_MONTHS}× aylık`} · bağlantılar: ${urls.urlM ? "aylık✔" : "aylık✖"} ${urls.urlY ? "yıllık✔" : "yıllık✖"}`);
  back(fd, "mesaj=" + encodeURIComponent("Paket ayarları kaydedildi. Shopier ürünlerinin fiyatını da aynı yapmayı unutmayın."));
}
async function grant(companyId: string, days: number, tier: Tier) {
  const c = await db.company.findUniqueOrThrow({ where: { id: companyId }, select: { premiumUntil: true } });
  const until = extendPremium(c.premiumUntil, days);
  await db.company.update({ where: { id: companyId }, data: { premiumUntil: until, planTier: tier } });
  return until;
}
const tierName = async (t: Tier) => (await loadPlans()).find((p) => p.tier === t)!.name;
export async function approveFirmPremium(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const req = await db.firmPremiumRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return back(fd);
  const r = await db.firmPremiumRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED", decidedById: a.id, decidedAt: new Date() } });
  if (r.count !== 1) return back(fd);
  // Eski kayıtlar (planTier/period NULL) = Profesyonel / aylık.
  const tier: Tier = parseTier(req.planTier) ?? "PROFESYONEL";
  const period: Period = parsePeriod(req.period) ?? "MONTHLY";
  const until = await grant(req.companyId, PERIOD_DAYS[period], tier);
  const name = await tierName(tier);
  await log(a.id, "FIRMPREMIUM_APPROVE", "FirmPremiumRequest", id, `${req.orderNo} · ${tier}/${period} → ${until.toISOString()}`);
  await notifyCompanyMembers(req.companyId, { type: "FIRM_PREMIUM_APPROVED", title: `${name} firma paketiniz açıldı 💎`, body: `Ödemeniz onaylandı. ${name} paketiniz (${period === "YEARLY" ? "yıllık" : "aylık"}) ${fmtDate(until)} tarihine kadar geçerli. Abonelik otomatik yenilenmez.`, link: "/firma-paneli" });
  back(fd);
}
export async function rejectFirmPremium(fd: FormData) {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const reason = String(fd.get("reason") || "").trim().slice(0, 300) || "Ödeme doğrulanamadı.";
  const req = await db.firmPremiumRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return back(fd);
  const r = await db.firmPremiumRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", rejectReason: reason, decidedById: a.id, decidedAt: new Date() } });
  if (r.count !== 1) return back(fd);
  await log(a.id, "FIRMPREMIUM_REJECT", "FirmPremiumRequest", id, reason);
  await notifyCompanyMembers(req.companyId, { type: "FIRM_PREMIUM_REJECTED", title: "Firma paketi başvurunuz onaylanmadı", body: `Sebep: ${reason} Sipariş numarasını kontrol edip yeniden başvurabilirsiniz.`, link: "/firma-premium" });
  back(fd);
}
/** Manuel verme/uzatma (firma adresi: /firma/<slug>). days: 1–365. */
export async function grantFirmPremiumManual(fd: FormData) {
  const a = await requireAdmin();
  const slug = String(fd.get("slug") || "").trim().replace(/^.*\/firma\//, "").replace(/[/?#].*$/, "");
  const tier = parseTier(fd.get("tier")) ?? "PROFESYONEL";
  const days = Math.max(1, Math.min(365, Math.floor(Number(fd.get("days")) || PERIOD_DAYS.MONTHLY)));
  const c = await db.company.findUnique({ where: { slug }, select: { id: true, name: true, claimed: true } });
  if (!c) return back(fd, "hata=" + encodeURIComponent("Bu adresle firma bulunamadı."));
  if (!c.claimed) return back(fd, "hata=" + encodeURIComponent("Paket yalnızca sahiplenilmiş (onaylı) firma hesaplarına verilebilir."));
  const until = await grant(c.id, days, tier);
  const name = await tierName(tier);
  await log(a.id, "FIRMPREMIUM_GRANT", "Company", c.id, `${tier} · ${days} gün → ${until.toISOString()}`);
  await notifyCompanyMembers(c.id, { type: "FIRM_PREMIUM_APPROVED", title: `${name} firma paketiniz açıldı 💎`, body: `Firmanıza ${name} paketi tanımlandı. ${fmtDate(until)} tarihine kadar geçerli.`, link: "/firma-paneli" });
  back(fd, "mesaj=" + encodeURIComponent(`${c.name}: ${name} paketi verildi (${fmtDate(until)} tarihine kadar).`));
}
export async function revokeFirmPremium(fd: FormData) {
  const a = await requireAdmin();
  const companyId = String(fd.get("companyId"));
  const c = await db.company.findUnique({ where: { id: companyId }, select: { premiumUntil: true, planTier: true } });
  if (c && activeTier(c)) {
    await db.company.update({ where: { id: companyId }, data: { premiumUntil: new Date(), premiumNoticeFor: null } });
    await log(a.id, "FIRMPREMIUM_REVOKE", "Company", companyId);
  }
  back(fd, "mesaj=" + encodeURIComponent("Paket kaldırıldı."));
}
/** Geçen ayın özetini aktif paketli firmalara gönderir (ay başına firma başına bir kez). Cron da aynı işlevi çağırır. */
export async function runMonthlySummaries(fd: FormData) {
  await requireAdmin();
  const r = await sendMonthlySummaries();
  back(fd, "mesaj=" + encodeURIComponent(`${r.month} özeti: ${r.sent} firmaya gönderildi, ${r.skipped} firma zaten almıştı.`));
}
