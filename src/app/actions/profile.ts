"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { isAvatarStyle, sanitizeBio } from "@/lib/author";
import { normalizeTrMobile, PHONE_INVALID, PHONE_TAKEN } from "@/lib/phone";

// Profil ayarları: Hakkımda (temizlenir), varsayılan avatar stili, "paylaşımlarım varsayılan anonim". Yalnızca oturum sahibinin kendi satırı.
export async function updateProfile(fd: FormData) {
  const u = await requireUser("/profil");
  const bio = sanitizeBio(String(fd.get("bio") || ""));
  const style = String(fd.get("avatarStyle") || "notr");
  await db.user.update({
    where: { id: u.id },
    data: { bio: bio || null, avatarStyle: isAvatarStyle(style) ? style : "notr", anonymousDefault: fd.get("anonymousDefault") === "on" },
  });
  redirect("/profil?profil=1");
}

// İsteğe bağlı telefon: boş bırakılırsa silinir; girildiyse doğrulanır, normalize edilir, başka hesapta olmamalıdır.
export async function updatePhone(fd: FormData) {
  const u = await requireUser("/profil");
  const raw = String(fd.get("phone") || "").trim();
  const fail = (m: string) => redirect(`/profil?telefonHata=${encodeURIComponent(m)}#telefon`);
  const phone = raw ? normalizeTrMobile(raw) : null;
  if (raw && !phone) fail(PHONE_INVALID);
  if (phone && phone !== u.phone) {
    const other = await db.user.findUnique({ where: { phone }, select: { id: true } });
    if (other && other.id !== u.id) fail(PHONE_TAKEN);
  }
  try {
    await db.user.update({ where: { id: u.id }, data: { phone } });
  } catch {
    fail(PHONE_TAKEN);
  }
  redirect("/profil?telefon=1#telefon");
}
