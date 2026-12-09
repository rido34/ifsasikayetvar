import { isAdSlot, recordAdEvent } from "@/lib/ad-analytics";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { slot?: unknown; eventType?: unknown };
    const slot = typeof body.slot === "string" ? body.slot : "";
    const eventType = body.eventType;
    if (!isAdSlot(slot) || (eventType !== "impression" && eventType !== "click")) {
      return Response.json({ error: "Geçersiz reklam etkinliği." }, { status: 400 });
    }
    await recordAdEvent(slot,eventType,request);
    return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({ error: "Etkinlik kaydedilemedi." }, { status: 400 });
  }
}
