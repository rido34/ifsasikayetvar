import { db } from "@/lib/db";
import { normalizeTr } from "@/lib/search";

export async function GET(req: Request) {
  const q = normalizeTr(new URL(req.url).searchParams.get("q") || "");
  if (q.length < 1) return Response.json([]);
  const items = await db.company.findMany({ where: { nameNorm: { contains: q }, slug: { not: "misafir-firma-onay-bekliyor" } }, select: { id: true, name: true, slug: true }, take: 8, orderBy: { name: "asc" } });
  return Response.json(items);
}
