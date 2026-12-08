import { getUpload } from "@/lib/storage";
import { UPLOAD_NAME_RE } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(_req:Request,{params}:{params:Promise<{name:string}>}) {
 const {name}=await params;
 if(!UPLOAD_NAME_RE.test(name)) return new Response("Bulunamadı",{status:404});
 const obj=await getUpload(name);
 if(!obj) return new Response("Bulunamadı",{status:404});
 const ext=name.split(".").pop();
 const type=ext==="png"?"image/png":ext==="webp"?"image/webp":"image/jpeg";
 return new Response(obj.body as ReadableStream,{headers:{"Content-Type":type,"Content-Length":String(obj.size),"Cache-Control":"public, max-age=31536000, immutable","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
}