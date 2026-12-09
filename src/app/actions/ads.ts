"use server";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { updateAdInquiryStatus } from "@/lib/ad-analytics";

const ALLOWED_SLOTS = ["home-top", "home-middle", "home-bottom", "home-footer", "global-top", "global-bottom", "global-left", "global-right", "packages-top", "packages-bottom", "contact-top", "contact-bottom", "help-top", "help-bottom", "legal-top", "legal-bottom"];
const FRAME_COLORS = ["gold", "red", "blue", "violet", "teal"];
const FRAME_STYLES = ["glow", "solid", "double"];
const ANIMATIONS = ["soft", "shine", "pulse", "none"];

export async function saveAdSlot(formData: FormData) {
  await requireAdmin();
  const slot = String(formData.get("slot") || "");
  const title = String(formData.get("title") || "").trim().slice(0, 80);
  const imageUrl = String(formData.get("imageUrl") || "").trim().slice(0, 1000);
  const videoUrl = String(formData.get("videoUrl") || "").trim().slice(0, 1000);
  const targetUrl = String(formData.get("targetUrl") || "").trim().slice(0, 1000);
  const mediaType = formData.get("mediaType") === "video" ? "video" : "image";
  const frameColor = String(formData.get("frameColor") || "gold");
  const frameStyle = String(formData.get("frameStyle") || "glow");
  const animation = String(formData.get("animation") || "soft");
  const startAt = String(formData.get("startAt") || "").trim().slice(0, 32);
  const endAt = String(formData.get("endAt") || "").trim().slice(0, 32);
  const enabled = formData.get("enabled") === "on";
  if (!ALLOWED_SLOTS.includes(slot)) redirect("/admin/reklam?error=slot");
  if (![imageUrl, videoUrl, targetUrl].every(value => !value || /^https:\/\//i.test(value) || value.startsWith("/api/reklam-"))) redirect("/admin/reklam?error=url");
  if (!FRAME_COLORS.includes(frameColor) || !FRAME_STYLES.includes(frameStyle) || !ANIMATIONS.includes(animation)) redirect("/admin/reklam?error=design");
  if (enabled && (!targetUrl || (mediaType === "video" ? !videoUrl : !imageUrl))) redirect("/admin/reklam?error=media");
  if ((startAt && Number.isNaN(Date.parse(startAt))) || (endAt && Number.isNaN(Date.parse(endAt))) || (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt))) redirect("/admin/reklam?error=schedule");
  const value = JSON.stringify({ title, imageUrl, videoUrl, targetUrl, mediaType, frameColor, frameStyle, animation, startAt: startAt ? new Date(startAt).toISOString() : null, endAt: endAt ? new Date(endAt).toISOString() : null, enabled });
  await db.setting.upsert({ where: { key: `ad:${slot}` }, create: { key: `ad:${slot}`, value }, update: { value } });
  revalidatePath("/");
  for (const page of ["iletisim", "yardim", "yasal/kullanim-kosullari", "paketler"]) revalidatePath(`/${page}`);
  revalidatePath("/admin/reklam");
  redirect("/admin/reklam?saved=1");
}


export async function setAdInquiryStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!/^ai[a-f0-9]{32}$/i.test(id) || !["CONTACTED", "APPROVED", "REJECTED"].includes(status)) redirect("/admin/reklam/basvurular?error=invalid");
  await updateAdInquiryStatus(id, status as "CONTACTED" | "APPROVED" | "REJECTED");
  revalidatePath("/admin/reklam/basvurular");
  redirect("/admin/reklam/basvurular?saved=1");
}
