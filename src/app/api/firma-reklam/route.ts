import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sessionUserRaw, userCompanyId, rateLimitRaw } from "@/lib/rawdb";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";
import { randomName, sniffVideo } from "@/lib/media";
import { sanitizeImage } from "@/lib/image";

export const dynamic = "force-dynamic";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

const allowedSlots = [
  "global-left", "global-right", "home-top", "home-middle", "home-bottom",
  "packages-top", "packages-bottom", "contact-bottom", "help-bottom", "legal-bottom",
];

function isSafeTargetUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  let uploadedName: string | null = null;
  try {
    if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu anda kullanılamıyor." }, 503);

    const user = await sessionUserRaw(req);
    if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
    if (user.role === "ADMIN") return json({ error: "Yönetici hesabıyla firma reklamı gönderilemez." }, 403);

    const companyId = await userCompanyId(user.id);
    if (!companyId) return json({ error: "Onaylı firma hesabı gerekli." }, 403);

    const limited = await rateLimitRaw("Reklam başvuru sınırına ulaştınız.", "company-ad:" + user.id, 5, 3600);
    if (limited) return json({ error: limited }, 429);

    const form = await req.formData();
    const platform = String(form.get("platform") || "");
    const placement = String(form.get("placement") || "").trim();
    const title = String(form.get("title") || "").trim();
    const bodyText = String(form.get("bodyText") || "").trim();
    const targetUrl = String(form.get("targetUrl") || "").trim();
    const durationDays = Number(String(form.get("durationDays") || "1"));
    const file = form.get("media");

    if (
      !["WEBSITE", "INSTAGRAM", "FACEBOOK", "TIKTOK", "YOUTUBE"].includes(platform) ||
      !allowedSlots.includes(placement) ||
      !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365 ||
      title.length < 2 || title.length > 100 ||
      bodyText.length < 2 || bodyText.length > 500 ||
      !isSafeTargetUrl(targetUrl) ||
      !(file instanceof File)
    ) {
      return json({ error: "Bilgileri kontrol edin. Başlık, açıklama, geçerli HTTPS bağlantısı ve görsel/video zorunludur." }, 400);
    }

    if (file.size < 1 || file.size > 20 * 1024 * 1024) {
      return json({ error: "Dosya en fazla 20 MB olabilir." }, 413);
    }

    // Do not trust the browser-supplied MIME type: inspect actual bytes before publishing media.
    const rawBytes = new Uint8Array(await file.arrayBuffer());
    const videoKind = sniffVideo(rawBytes.subarray(0, 64));
    let safeBytes: Uint8Array;
    let safeType: string;
    let ext: string;
    let mediaType: "IMAGE" | "VIDEO";
    if (videoKind) {
      safeBytes = rawBytes;
      safeType = videoKind.type;
      ext = videoKind.ext;
      mediaType = "VIDEO";
    } else {
      const clean = sanitizeImage(rawBytes);
      if (!clean) return json({ error: "Yalnızca geçerli JPG, PNG, WEBP, MP4, MOV veya WEBM dosyaları yüklenebilir." }, 415);
      safeBytes = clean.bytes;
      safeType = clean.type;
      ext = clean.ext;
      mediaType = "IMAGE";
    }

    uploadedName = randomName(ext);
    await putUpload(uploadedName, safeBytes, safeType);

    const db = (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
    const now = new Date().toISOString();
    const id = "ca" + crypto.randomUUID().replace(/-/g, "");
    await db.prepare(
      `INSERT INTO "CompanyAdRequest" ("id","companyId","userId","platform","placement","title","bodyText","targetUrl","mediaType","mediaKey","durationDays","status","createdAt","updatedAt") VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,'PENDING',?12,?12)`,
    ).bind(
      id, companyId, user.id, platform, placement, title.slice(0, 100), bodyText.slice(0, 500),
      targetUrl, mediaType, uploadedName, durationDays, now,
    ).run();

    return json({ ok: true, id }, 201);
  } catch {
    if (uploadedName) {
      try { await deleteUpload(uploadedName); } catch { /* Orphan cleanup must not hide the request error. */ }
    }
    return json({ error: "Başvuru kaydedilemedi. Lütfen tekrar deneyin." }, 500);
  }
}
