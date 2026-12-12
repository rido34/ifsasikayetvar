import { requireAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { films as defaults, type Film } from "@/lib/film-catalog";

export const dynamic = "force-dynamic";
const textFields: (keyof Film)[] = ["title","year","genre","duration","synopsis","license","credit","source","licenseUrl","tagline","posterUrl"];

function validUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:"; } catch { return false; }
}

export async function GET() {
  await requireAdmin();
  const saved = await db.setting.findUnique({ where: { key: "tvFilmCatalog" } });
  let catalog = defaults;
  if (saved?.value) {
    try { const parsed = JSON.parse(saved.value); if (Array.isArray(parsed) && parsed.length) { const defaultsById = new Map(defaults.map((film) => [film.id, film])); catalog = parsed.map((film: Film) => ({ ...film, posterUrl: film.posterUrl || defaultsById.get(film.id)?.posterUrl, descriptions: film.descriptions || defaultsById.get(film.id)?.descriptions })); } } catch {}
  }
  return Response.json({ films: catalog }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  try {
  await requireAdmin();
  let body: { films?: unknown };
  try { body = await req.json() as { films?: unknown }; } catch { return Response.json({ error: "REDDEDİLDİ: Geçersiz JSON." }, { status: 400 }); }
  if (!Array.isArray(body.films) || body.films.length > 100) return Response.json({ error: "REDDEDİLDİ: Film listesi geçersiz." }, { status: 400 });
  const known = new Map(defaults.map((film) => [film.id, film]));
  const clean: Film[] = [];
  for (const raw of body.films) {
    if (!raw || typeof raw !== "object") return Response.json({ error: "REDDEDİLDİ: Film kaydı geçersiz." }, { status: 400 });
    const item = raw as Record<string, unknown>;
    const base = known.get(String(item.id));
    if (!base) return Response.json({ error: "REDDEDİLDİ: Tanımlanmamış film kaydı." }, { status: 400 });
    const film: Film = { ...base };
    for (const field of textFields) {
      const value = item[field];
      if (value !== undefined) {
        if (typeof value !== "string" || value.length > (field === "synopsis" || field === "credit" ? 2500 : 500)) return Response.json({ error: `REDDEDİLDİ: Geçersiz alan: ${field}` }, { status: 400 });
        if ((field === "source" || field === "licenseUrl") && value && !validUrl(value)) return Response.json({ error: "REDDEDİLDİ: Kaynak ve lisans adresleri HTTPS olmalı." }, { status: 400 });
        if (field === "posterUrl" && value && !(value.startsWith("/") && !value.startsWith("//")) && !validUrl(value)) return Response.json({ error: "REDDEDİLDİ: Afiş adresi site içi bir yol veya HTTPS adresi olmalı." }, { status: 400 });
        (film as unknown as Record<string, unknown>)[field] = value;
      }
    }
    film.active = item.active !== false;
    film.featured = item.featured === true;
    if (typeof item.addedAt === "string" && !Number.isNaN(Date.parse(item.addedAt))) film.addedAt = item.addedAt;
    clean.push(film);
  }
  if (clean.filter((film) => film.featured && film.active).length > 1) return Response.json({ error: "REDDEDİLDİ: Yalnızca bir film öne çıkarılabilir." }, { status: 400 });
  await db.setting.upsert({
    where: { key: "tvFilmCatalog" },
    create: { key: "tvFilmCatalog", value: JSON.stringify(clean) },
    update: { value: JSON.stringify(clean), updatedAt: new Date() },
  });
  const saved = await db.setting.findUnique({ where: { key: "tvFilmCatalog" } });
  console.log("[tv-films] kayit sonrasi:", saved ? "VAR" : "YOK");
  return Response.json({ ok: true, count: clean.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { error: "KAYIT HATASI: " + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}
