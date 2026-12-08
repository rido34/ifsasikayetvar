import { nabizData } from "@/lib/rawdb";

// Ana sayfa ve "Canlı İzle" için hafif JSON. Ham D1 (Prisma yok) + isolate içinde 15 sn önbellek; tarayıcı/kenar için kısa Cache-Control.
export async function GET(req: Request) {
  const n = Number(new URL(req.url).searchParams.get("n") ?? 8);
  try {
    const data = await nabizData(Number.isFinite(n) ? n : 8);
    return Response.json(data, { headers: { "Cache-Control": "public, max-age=10, s-maxage=15, stale-while-revalidate=30" } });
  } catch {
    return Response.json({ error: "Geçici hata" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
