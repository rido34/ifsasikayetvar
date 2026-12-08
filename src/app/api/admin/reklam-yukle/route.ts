import { requireAdmin } from "@/lib/session";
import { sanitizeImage } from "@/lib/image";
import { randomName } from "@/lib/media";
import { putUpload, uploadsEnabled } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req:Request) {
 await requireAdmin();
 if(!uploadsEnabled()) return Response.json({error:"Görsel depolama şu anda etkin değil."},{status:503});
 const form=await req.formData();
 const file=form.get("file");
 if(!(file instanceof File)) return Response.json({error:"Görsel dosyası seçilmedi."},{status:400});
 if(file.size<=0||file.size>5*1024*1024) return Response.json({error:"Görsel 5 MB sınırını aşmamalı."},{status:413});
 const clean=sanitizeImage(new Uint8Array(await file.arrayBuffer()));
 if(!clean) return Response.json({error:"Yalnızca geçerli JPG, PNG veya WEBP görselleri yüklenebilir."},{status:415});
 const name=randomName(clean.ext);
 await putUpload(name,clean.bytes,clean.type);
 return Response.json({url:`/api/uploads/${name}`},{headers:{"Cache-Control":"no-store"}});
}