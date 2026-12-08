"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { destroySession, getSession, requireUser } from "@/lib/session";
import { mailEnabled, sendMail } from "@/lib/mail";
import { verificationRequired } from "@/lib/access";
import { verifyTurnstile } from "@/lib/turnstile";
import { randomToken, sha256Hex } from "@/lib/util";
import { verifyUnsubToken } from "@/lib/notify";
import { normalizeTrMobile, PHONE_INVALID, PHONE_TAKEN } from "@/lib/phone";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRate } from "@/lib/ratelimit";
import { clientInfo } from "@/lib/request";
import { appUrl, SITE_NAME } from "@/config/site";

export type FormState = { error?: string; ok?: string } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalı").max(60),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(100),
  phone: z.string().trim().max(30).optional().default(""),
  kvkk: z.literal("on", { message: "KVKK Aydınlatma Metni ve Kullanım Koşulları'nı onaylamalısınız" }),
});

function safeNext(n: FormDataEntryValue | null) {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/profil";
}

const VERIFY_TTL_MS = 24 * 3600 * 1000;

// Doğrulama linki gönderir (süreli: 24 saat, tek kullanımlık). Veritabanında yalnızca SHA-256 özeti tutulur.
async function sendVerification(user: { id: string; email: string; name: string }) {
  const token = randomToken();
  await db.user.update({ where: { id: user.id }, data: { verifyToken: await sha256Hex(token), verifyExpires: new Date(Date.now() + VERIFY_TTL_MS) } });
  return sendMail(
    user.email,
    `${SITE_NAME} - E-posta adresinizi doğrulayın`,
    `Merhaba ${user.name},\n\nHesabınızı doğrulamak için (24 saat geçerli, tek kullanımlık): ${appUrl()}/dogrula?token=${token}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.\n`,
  );
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;
  // Telefon İSTEĞE BAĞLI: girildiyse doğrulanır, +905XXXXXXXXX biçimine çevrilir ve benzersiz olmalıdır.
  const phone = parsed.data.phone ? normalizeTrMobile(parsed.data.phone) : null;
  if (parsed.data.phone && !phone) return { error: PHONE_INVALID };
  const { ip } = await clientInfo();
  const limited = await checkRate("signup", ip);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  if (await db.user.findUnique({ where: { email } })) return { error: "Bu e-posta ile zaten bir hesap var." };
  if (phone && (await db.user.findUnique({ where: { phone } }))) return { error: PHONE_TAKEN };
  // E-posta gönderimi KAPALIYSA (EMAIL_ENABLED) doğrulama istenmez: üyeler otomatik doğrulanır (eski davranış).
  const needVerify = verificationRequired();
  let user;
  try {
    user = await db.user.create({
      data: { name, email, phone, passwordHash: await hashPassword(password), emailVerified: needVerify ? null : new Date() },
    });
  } catch {
    // Eşzamanlı kayıtta benzersizlik (e-posta/telefon) ihlali
    return { error: phone ? `${PHONE_TAKEN} (veya bu e-posta zaten kayıtlı)` : "Bu e-posta ile zaten bir hesap var." };
  }
  if (needVerify) await sendVerification(user);
  const s = await getSession();
  s.userId = user.id;
  await s.save();
  // Kayıt sonrası karşılama + paketler adımı (atlanabilir; "Devam et" doğrulama/profil sayfasına götürür).
  redirect("/hosgeldin");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const { ip } = await clientInfo();
  const limited = await checkRate("login", ip);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) return { error: "E-posta veya şifre hatalı." };
  const s = await getSession();
  s.userId = user.id;
  await s.save();
  redirect(user.role === "ADMIN" && !fd.get("next") ? "/admin" : safeNext(fd.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function resendVerification() {
  const s = await getSession();
  if (!s.userId) redirect("/giris");
  const user = await db.user.findUnique({ where: { id: s.userId } });
  if (user && !user.emailVerified && mailEnabled()) {
    const { ip } = await clientInfo();
    const limited = (await checkRate("verifyResend", `u:${user.id}`)) || (await checkRate("verifyResend", `ip:${ip}`));
    if (limited) redirect(`/dogrula-bekleniyor?hata=${encodeURIComponent(limited)}`);
    await sendVerification(user);
  }
  redirect("/dogrula-bekleniyor?tekrar=1");
}

/** Doğrulama linkini tüketir (POST ile; e-posta tarayıcıları linki önceden açsa bile token yanmaz). */
export async function confirmVerification(fd: FormData) {
  const token = String(fd.get("token") || "");
  let ok = false;
  if (token.length >= 32) {
    const hash = await sha256Hex(token);
    const user = await db.user.findUnique({ where: { verifyToken: hash } });
    if (user && user.verifyExpires && user.verifyExpires.getTime() > Date.now()) {
      // Tek kullanımlık: yalnızca token hâlâ yerindeyse güncelle.
      const r = await db.user.updateMany({ where: { id: user.id, verifyToken: hash }, data: { emailVerified: user.emailVerified ?? new Date(), verifyToken: null, verifyExpires: null } });
      ok = r.count === 1;
    }
  }
  redirect(`/dogrula?${ok ? "tamam=1" : "gecersiz=1"}`);
}

// ---------- Şifremi unuttum ----------
const RESET_TTL_MS = 60 * 60 * 1000;
const GENERIC_RESET_OK = "Bu e-posta adresiyle kayıtlı bir hesap varsa, şifre sıfırlama linki gönderildi (1 saat geçerli). Lütfen gelen kutunuzu ve spam klasörünü kontrol edin.";

export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(String(fd.get("email") || ""));
  if (!email.success) return { error: "Geçerli bir e-posta girin." };
  if (!mailEnabled()) return { error: "E-posta gönderimi şu anda kapalı olduğu için şifre sıfırlama linki gönderilemiyor. Lütfen İletişim sayfasından bize yazın." };
  const { ip } = await clientInfo();
  const limited = await checkRate("resetIp", ip);
  if (limited) return { error: limited };
  const bot = await verifyTurnstile(fd, ip);
  if (bot) return { error: bot };
  // Aynı adrese saatte 3'ten fazla istekte sessizce gönderme (hesabın var olup olmadığı belli olmaz).
  const over = await checkRate("resetEmail", email.data);
  const user = over ? null : await db.user.findUnique({ where: { email: email.data } });
  if (user) {
    const token = randomToken();
    await db.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
    await db.passwordReset.create({ data: { userId: user.id, tokenHash: await sha256Hex(token), expiresAt: new Date(Date.now() + RESET_TTL_MS), ip } });
    await sendMail(
      user.email,
      `${SITE_NAME} - Şifre sıfırlama`,
      `Merhaba ${user.name},\n\nŞifrenizi sıfırlamak için (1 saat geçerli, tek kullanımlık): ${appUrl()}/sifre-sifirla?token=${token}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayın; şifreniz değişmez.\n`,
    );
  }
  return { ok: GENERIC_RESET_OK };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") || "");
  const password = String(fd.get("password") || "");
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı" };
  if (password.length > 100) return { error: "Şifre en fazla 100 karakter olabilir" };
  if (password !== String(fd.get("password2") || "")) return { error: "Şifreler aynı değil" };
  const { ip } = await clientInfo();
  const limited = await checkRate("resetTry", ip);
  if (limited) return { error: limited };
  const hash = await sha256Hex(token);
  const row = token.length >= 32 ? await db.passwordReset.findUnique({ where: { tokenHash: hash } }) : null;
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return { error: "Bu link geçersiz, süresi dolmuş veya daha önce kullanılmış. Lütfen yeni bir link isteyin." };
  // Tek kullanımlık: yalnızca hâlâ kullanılmamışsa tüket (eşzamanlı iki istekten biri kazanır).
  const used = await db.passwordReset.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (used.count !== 1) return { error: "Bu link daha önce kullanılmış. Lütfen yeni bir link isteyin." };
  const u = await db.user.findUnique({ where: { id: row.userId } });
  await db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password), ...(u && !u.emailVerified ? { emailVerified: new Date(), verifyToken: null, verifyExpires: null } : {}) } });
  await db.passwordReset.updateMany({ where: { userId: row.userId, usedAt: null }, data: { usedAt: new Date() } });
  redirect("/giris?sifre=yenilendi");
}

// ---------- E-posta bildirim tercihi ----------
export async function setNotifyEmail(fd: FormData) {
  const u = await requireUser("/profil");
  await db.user.update({ where: { id: u.id }, data: { notifyEmail: fd.get("notifyEmail") === "on", announceEmail: fd.get("announceEmail") === "on" } });
  redirect("/profil?tercih=1");
}

/** E-postadaki "bildirimleri durdur" linki (imzalı, giriş gerektirmez). */
export async function unsubscribeEmail(fd: FormData) {
  const id = String(fd.get("u") || "");
  const t = String(fd.get("t") || "");
  if (id && (await verifyUnsubToken(id, t))) {
    await db.user.updateMany({ where: { id }, data: { notifyEmail: false } });
    redirect("/bildirim-tercihi?tamam=1");
  }
  redirect("/bildirim-tercihi?gecersiz=1");
}
