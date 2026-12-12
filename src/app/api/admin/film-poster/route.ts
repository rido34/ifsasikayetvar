import { currentUser } from "@/lib/session";
import { sanitizeImage } from "@/lib/image";
import { putUpload } from "@/lib/storage";
import { db } from "@/lib/db";
import { getFilmCatalog, type Film } from "@/lib/film-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Bu işlem için yönetici yetkisi gerekiyor." }, 403);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Geçersiz dosya formu." }, 400);
  }
  const file = form.get("file");
  const filmIdValue = form.get("filmId") ?? new URL(req.url).searchParams.get("filmId");
  const filmId = typeof filmIdValue === "string" ? filmIdValue.trim() : "";
  if (!filmId) return json({ error: "Film kimliği (filmId) gerekli." }, 400);
  if (!(file instanceof File)) return json({ error: "Afiş dosyası seçilmedi." }, 400);
  if (file.size <= 0) return json({ error: "Afiş dosyası boş." }, 400);
  if (file.size > MAX_POSTER_BYTES) return json({ error: "Afiş dosyası en fazla 5 MB olabilir." }, 413);

  const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
  if (!allowedTypes.has(file.type)) return json({ error: "Afiş JPG, PNG veya WEBP olmalı." }, 415);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const clean = sanitizeImage(bytes);
  if (!clean || clean.type !== file.type) return json({ error: "Dosyanın gerçek görsel türü doğrulanamadı." }, 415);

  const name = `film-posters/${crypto.randomUUID()}${clean.ext}`;
  try {
    await putUpload(name, clean.bytes, clean.type);
  } catch {
    return json({ error: "Afiş R2 depolamasına yazılamadı. UPLOADS bağlantısını kontrol edin." }, 503);
  }

  const url = `/api/film-poster/${name.slice("film-posters/".length)}`;
  try {
    const saved = await db.setting.findUnique({ where: { key: "tvFilmCatalog" } });
    let catalog: Film[];
    if (!saved) {
      catalog = await getFilmCatalog();
      const film = catalog.find((item) => item.id === filmId);
      if (!film) return json({ url, saved: false, error: `Katalogda "${filmId}" kimlikli film bulunamadı.` });
      film.posterUrl = url;
      await db.setting.create({ data: { key: "tvFilmCatalog", value: JSON.stringify(catalog) } });
    } else {
      const parsed: unknown = JSON.parse(saved.value);
      if (!Array.isArray(parsed)) throw new Error("tvFilmCatalog kaydı geçerli bir film listesi değil.");
      const catalog = parsed as Film[];
      const film = catalog.find((item) => item?.id === filmId);
      if (!film) return json({ url, saved: false, error: `Katalogda "${filmId}" kimlikli film bulunamadı.` });
      film.posterUrl = url;
      await db.setting.update({
        where: { key: "tvFilmCatalog" },
        data: { value: JSON.stringify(catalog), updatedAt: new Date() },
      });
    }
    return json({ url, saved: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Bilinmeyen veritabanı hatası.";
    return json({ url, saved: false, error: detail });
  }
}
