import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const videos = await db.tvVideo.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 50 });
  return Response.json(videos.map((video) => ({ id: video.id, title: video.title, description: video.description, category: video.category, publishedAt: video.publishedAt, url: `/api/tv/video/${video.storageKey}` })), { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
