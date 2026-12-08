import { normalizeTr } from "@/lib/search";
import { searchSuggest } from "@/lib/rawdb";

// Arama kutusu önerileri (firma + şikayet). Prisma'sız, tek D1 batch'i; kısa süreli tarayıcı önbelleği.
export async function GET(req: Request) {
  const q = normalizeTr(new URL(req.url).searchParams.get("q") || "").slice(0, 60);
  const empty = { companies: [], complaints: [] };
  if (q.length < 2) return Response.json(empty);
  try {
    return Response.json(await searchSuggest(q), { headers: { "Cache-Control": "public, max-age=30" } });
  } catch {
    return Response.json(empty);
  }
}
