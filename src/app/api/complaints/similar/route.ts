import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { normalizeTr } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("q") || "").slice(0, 120);
  const normalized = normalizeTr(raw);
  const terms = normalized.split(/\s+/).filter((term) => term.length >= 3).slice(0, 4);
  if (terms.length === 0) return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "no-store" } });

  const items = await db.complaint.findMany({
    where: {
      status: "APPROVED",
      OR: terms.map((term) => ({ searchText: { contains: term } })),
    },
    orderBy: [{ meTooCount: "desc" }, { createdAt: "desc" }],
    take: 4,
    select: {
      id: true,
      title: true,
      createdAt: true,
      company: { select: { name: true } },
    },
  });

  return NextResponse.json(
    { items: items.map((item) => ({ id: item.id, title: item.title, company: item.company.name, createdAt: item.createdAt })) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
