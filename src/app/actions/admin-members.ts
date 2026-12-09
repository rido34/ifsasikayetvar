"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { mailEnabled, sendMail } from "@/lib/mail";
import { sanitizePlain } from "@/lib/text";
import { appUrl, SITE_NAME } from "@/config/site";

export async function sendSelectedMemberEmail(fd: FormData) {
  const admin = await requireAdmin();
  const subject = sanitizePlain(String(fd.get("subject") || ""), 120);
  const message = sanitizePlain(String(fd.get("message") || ""), 4000);
  const ids = [...new Set(fd.getAll("userId").map(String).filter(Boolean))];

  const fail = (reason: string): never => redirect("/admin/uyeler?hata=" + encodeURIComponent(reason));
  if (subject.length < 3 || message.length < 5) fail("Konu en az 3, mesaj en az 5 karakter olmalı.");
  if (!ids.length) fail("Önce en az bir üye seç.");
  if (ids.length > 40) fail("Tek gönderimde en fazla 40 üye seçebilirsin. Diğer üyeler için yeni gönderim yap.");
  if (!mailEnabled()) fail("E-posta servisi aktif değil. EMAIL_ENABLED ve e-posta sağlayıcısını kontrol et.");

  const users = await db.user.findMany({
    where: { id: { in: ids }, role: "USER", companyId: null },
    select: { id: true, name: true, email: true, emailVerified: true, announceEmail: true },
  });
  const eligible = users.filter((u) => !!u.emailVerified && u.announceEmail !== false);
  if (!eligible.length) fail("Seçilen üyelerin hiçbiri doğrulanmış ve e-posta izni açık değil.");

  let sent = 0;
  let failed = 0;
  for (const user of eligible) {
    const ok = await sendMail(
      user.email,
      subject,
      "Merhaba " + user.name + ",\n\n" + message + "\n\n--\n" + SITE_NAME + "\n" + appUrl(),
    );
    if (ok) sent++; else failed++;
  }

  const skipped = ids.length - eligible.length;
  await db.moderationLog.create({
    data: {
      adminId: admin.id,
      action: "SEND_SELECTED_MEMBER_EMAIL",
      targetType: "User",
      targetId: ids.join(",").slice(0, 500),
      note: "Seçilen: " + ids.length + " · Gönderildi: " + sent + " · Başarısız: " + failed + " · Atlandı (izin/doğrulama): " + skipped + " · Konu: " + subject,
    },
  });
  revalidatePath("/admin/uyeler");
  redirect("/admin/uyeler?sonuc=" + [sent, failed, skipped].join("-"));
}
