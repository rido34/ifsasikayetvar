import { createAdInquiry } from "@/lib/ad-analytics";
import { rateLimitRaw } from "@/lib/rawdb";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip));
    const key = Array.from(new Uint8Array(digest).slice(0,12),b=>b.toString(16).padStart(2,"0")).join("");
    const limited = await rateLimitRaw("Başvuru sınırına ulaşıldı","ad-inquiry:"+key,5,3600);
    if (limited) return Response.json({error:limited},{status:429});
    const data = await request.json() as Record<string,unknown>;
    const clean = (key:string,max:number) => typeof data[key] === "string" ? (data[key] as string).trim().slice(0,max) : "";
    const input = { company:clean("company",120), contactName:clean("contactName",100), email:clean("email",180), phone:clean("phone",40), website:clean("website",300), message:clean("message",2000), requestedPlacement:clean("requestedPlacement",120) };
    if (!input.company || !input.contactName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) || input.message.length < 10) return Response.json({error:"Firma, iletişim kişisi, geçerli e-posta ve en az 10 karakterlik mesaj gerekli."},{status:400});
    if (input.website && !/^https:\/\//i.test(input.website)) return Response.json({error:"Web sitesi https:// ile başlamalı."},{status:400});
    await createAdInquiry(input);
    return Response.json({ok:true},{status:201});
  } catch {
    return Response.json({error:"Başvuru şu anda alınamadı."},{status:500});
  }
}
