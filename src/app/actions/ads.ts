"use server";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { updateAdInquiryStatus } from "@/lib/ad-analytics";
import { normalizeAdMediaUrl } from "@/lib/ad-media";

const ALLOWED_SLOTS = ["home-top", "home-middle", "home-bottom", "home-footer", "global-top", "global-bottom", "global-left", "global-right", "packages-top", "packages-bottom", "contact-top", "contact-bottom", "help-top", "help-bottom", "legal-top", "legal-bottom"];
const FRAME_COLORS = ["gold", "red", "blue", "violet", "teal"];
const FRAME_STYLES = ["glow", "solid", "double"];
const ANIMATIONS = ["soft", "shine", "pulse", "none"];

export async function saveAdSlot(formData: FormData) {
  await requireAdmin();
  const slot = String(formData.get("slot") || "");
  const title = String(formData.get("title") || "").trim().slice(0, 80);
  const imageUrl = normalizeAdMediaUrl(String(formData.get("imageUrl") || "").slice(0, 1000));
  const videoUrl = normalizeAdMediaUrl(String(formData.get("videoUrl") || "").slice(0, 1000));
  const targetUrl = String(formData.get("targetUrl") || "").trim().slice(0, 1000);
  const mediaRaw = String(formData.get("mediaType") || "image");
  const mediaType = ["image","video","text","combined"].includes(mediaRaw) ? mediaRaw : "image";
  const frameColor = String(formData.get("frameColor") || "gold");
  const frameStyle = String(formData.get("frameStyle") || "glow");
  const animation = String(formData.get("animation") || "soft");
  const startAt = String(formData.get("startAt") || "").trim().slice(0, 32);
  const endAt = String(formData.get("endAt") || "").trim().slice(0, 32);
  const enabled = formData.get("enabled") === "on";
  const bodyText = String(formData.get("bodyText") || "").trim().slice(0, 240);
  const buttonText = String(formData.get("buttonText") || "İncele").trim().slice(0, 32);
  const fontFamily = String(formData.get("fontFamily") || "system");
  const textAnimation = String(formData.get("textAnimation") || "none");
  const background = String(formData.get("background") || "dark");
  const cornerRadius = Number(formData.get("cornerRadius") || 16);
  const duration = Number(formData.get("duration") || 5);
  const alignment = String(formData.get("alignment") || "center");
  const fit = String(formData.get("fit") || "contain");
  const desktopSize = String(formData.get("desktopSize") || "970x120");
  const mobileSize = String(formData.get("mobileSize") || "320x100");
  if (!ALLOWED_SLOTS.includes(slot)) redirect("/admin/reklam?error=slot");
  if (![imageUrl, videoUrl, targetUrl].every(value => !value || /^https:\/\//i.test(value) || value.startsWith("/api/reklam-"))) redirect("/admin/reklam?error=url");
  if (!FRAME_COLORS.includes(frameColor) || !FRAME_STYLES.includes(frameStyle) || !ANIMATIONS.includes(animation)) redirect("/admin/reklam?error=design");
  if (!["system","sans","serif","mono"].includes(fontFamily) || !["none","fade","slide","type"].includes(textAnimation) || !["dark","light","red","gold","transparent"].includes(background) || !["left","center","right"].includes(alignment) || !["contain","cover"].includes(fit) || ![3,5,10].includes(duration) || ![8,12,16,24].includes(cornerRadius) || !["970x120","728x90","300x600","300x250"].includes(desktopSize) || !["320x100","300x250"].includes(mobileSize)) redirect("/admin/reklam?error=design");
  if (enabled && (!targetUrl || (mediaType === "video" ? !videoUrl : mediaType === "image" ? !imageUrl : mediaType === "combined" ? !imageUrl : !(title || bodyText)))) redirect("/admin/reklam?error=media");
  if ((startAt && Number.isNaN(Date.parse(startAt))) || (endAt && Number.isNaN(Date.parse(endAt))) || (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt))) redirect("/admin/reklam?error=schedule");
  const value = JSON.stringify({ title, bodyText, buttonText, fontFamily, textAnimation, background, cornerRadius, duration, alignment, fit, desktopSize, mobileSize, imageUrl, videoUrl, targetUrl, mediaType, frameColor, frameStyle, animation, startAt: startAt ? new Date(startAt).toISOString() : null, endAt: endAt ? new Date(endAt).toISOString() : null, enabled });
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


type AdCampaign = { id:string; slot:string; title:string; bodyText:string; imageUrl:string; videoUrl:string; targetUrl:string; mediaType:"image"|"video"|"text"; priority:number; startAt:string|null; endAt:string|null; enabled:boolean; createdAt:string };

const AD_CAMPAIGN_LIMIT = 300;

/** Setting JSON listesini kayıpsız günceller; eşzamanlı admin işlemlerinde compare-and-swap kullanır. */
async function updateAdCampaigns(mutator: (items: AdCampaign[]) => AdCampaign[]) {
  const key = "ad:campaigns";
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await db.setting.findUnique({ where: { key } });
    let items: AdCampaign[] = [];
    if (current) {
      let parsed: unknown;
      try { parsed = JSON.parse(current.value); }
      catch { throw new Error("Reklam kampanyaları verisi okunamadı; kayıt güvenlik için durduruldu."); }
      if (!Array.isArray(parsed)) throw new Error("Reklam kampanyaları verisi geçersiz; kayıt güvenlik için durduruldu.");
      items = parsed as AdCampaign[];
    }
    const next = mutator(items);
    const value = JSON.stringify(next);
    if (!current) {
      try {
        await db.setting.create({ data: { key, value } });
        return;
      } catch {
        // Başka bir istek ilk kaydı oluşturdu; yeni veriyi okuyup tekrar dene.
        continue;
      }
    }
    const changed = await db.setting.updateMany({ where: { key, value: current.value }, data: { value } });
    if (changed.count === 1) return;
  }
  throw new Error("Reklam listesi aynı anda güncelleniyor. Lütfen yeniden deneyin.");
}

export async function saveAdCampaign(formData:FormData) {
  await requireAdmin();
  const slot=String(formData.get("slot")||"");
  const title=String(formData.get("title")||"").trim().slice(0,80);
  const bodyText=String(formData.get("bodyText")||"").trim().slice(0,240);
  const imageUrl=normalizeAdMediaUrl(String(formData.get("imageUrl")||"").slice(0,1000));
  const videoUrl=normalizeAdMediaUrl(String(formData.get("videoUrl")||"").slice(0,1000));
  const targetUrl=String(formData.get("targetUrl")||"").trim().slice(0,1000);
  const mediaType=String(formData.get("mediaType")||"image");
  const priority=Math.max(1,Math.min(100,Number(formData.get("priority")||50)));
  const start=String(formData.get("startAt")||"").trim();
  const end=String(formData.get("endAt")||"").trim();
  const enabled=formData.get("enabled")==="on";
  if(!ALLOWED_SLOTS.includes(slot)||!["image","video","text"].includes(mediaType)) redirect("/admin/reklam?error=campaign");
  if(!targetUrl.toLowerCase().startsWith("https://")) redirect("/admin/reklam?error=url");
  const validImageUrl = /^https:\/\//i.test(imageUrl) || /^\/api\/reklam-gorsel\/[a-f0-9]{32}\.(jpg|png|webp)$/i.test(imageUrl);
  const validVideoUrl = /^https:\/\//i.test(videoUrl) || /^\/api\/reklam-video\/[a-f0-9]{32}\.(mp4|mov|webm)$/i.test(videoUrl);
  if(mediaType==="image"&&!validImageUrl) redirect("/admin/reklam?error=media");
  if(mediaType==="video"&&!validVideoUrl) redirect("/admin/reklam?error=media");
  if(mediaType==="text"&&!title&&!bodyText) redirect("/admin/reklam?error=media");
  if((start&&Number.isNaN(Date.parse(start)))||(end&&Number.isNaN(Date.parse(end)))||(start&&end&&Date.parse(end)<=Date.parse(start))) redirect("/admin/reklam?error=schedule");
  const row:AdCampaign={id:"ac"+crypto.randomUUID().replace(/-/g,""),slot,title,bodyText,imageUrl,videoUrl,targetUrl,mediaType:mediaType as AdCampaign["mediaType"],priority,startAt:start?new Date(start).toISOString():null,endAt:end?new Date(end).toISOString():null,enabled,createdAt:new Date().toISOString()};
  try {
    await updateAdCampaigns((items) => {
      // Yalnızca süresi dolmuş kayıtları temizle; aktif veya gelecekte başlayacak kampanyalar korunur.
      const now = Date.now();
      const retained = items.filter((item) => !item.endAt || !Number.isFinite(Date.parse(item.endAt)) || Date.parse(item.endAt) > now);
      if (retained.length >= AD_CAMPAIGN_LIMIT) throw new Error("En fazla 300 süresi dolmamış kampanya saklanabilir. Önce eski kampanyaları silin.");
      return [...retained, row];
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Reklam kaydedilemedi.";
    redirect("/admin/reklam?error=" + encodeURIComponent(message));
  }
  revalidatePath("/"); revalidatePath("/admin/reklam");
  redirect("/admin/reklam?campaignSaved=1");
}

export async function deleteAdCampaign(formData:FormData) {
  await requireAdmin();
  const id=String(formData.get("id")||"");
  if (!/^ac[a-f0-9]{32}$/i.test(id)) redirect("/admin/reklam?error=campaign");
  try {
    await updateAdCampaigns((items) => items.filter((item) => item.id !== id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Reklam silinemedi.";
    redirect("/admin/reklam?error=" + encodeURIComponent(message));
  }
  revalidatePath("/"); revalidatePath("/admin/reklam");
  redirect("/admin/reklam?campaignDeleted=1");
}
