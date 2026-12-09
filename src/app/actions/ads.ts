"use server";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function saveAdSlot(formData: FormData) {
  await requireAdmin();
  const slot = String(formData.get("slot") || "");
  const title = String(formData.get("title") || "").trim().slice(0, 80);
  const imageUrl = String(formData.get("imageUrl") || "").trim().slice(0, 1000);
  const targetUrl = String(formData.get("targetUrl") || "").trim().slice(0, 1000);
  const enabled = formData.get("enabled") === "on";
  const allowed = ["home-top", "home-middle", "home-bottom", "home-footer", "global-top", "global-bottom", "global-left", "global-right", ...["contact", "help", "legal", "packages"].flatMap(page => [`${page}-top`, `${page}-bottom`])];
  if (!allowed.includes(slot)) redirect("/admin/reklam?error=slot");
  for (const value of [imageUrl, targetUrl]) {
    if (value && !/^https:\/\//i.test(value)) redirect("/admin/reklam?error=url");
  }
  const value = JSON.stringify({ title, imageUrl, targetUrl, enabled });
  await db.setting.upsert({ where: { key: `ad:${slot}` }, create: { key: `ad:${slot}`, value }, update: { value } });
  revalidatePath("/");
  for (const page of ["iletisim", "yardim", "yasal/kullanim-kosullari", "paketler"]) revalidatePath(`/${page}`);
  revalidatePath("/admin/reklam");
  redirect("/admin/reklam?saved=1");
}
