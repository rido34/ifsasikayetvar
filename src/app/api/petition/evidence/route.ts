import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { currentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_FILE = 5 * 1024 * 1024;
const MAX_TOTAL = 10 * 1024 * 1024;
const allowed = new Set(["image/jpeg", "image/png", "application/pdf"]);
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
function bucket(): R2Bucket { return (getCloudflareContext().env as unknown as { UPLOADS: R2Bucket }).UPLOADS; }
function ownerToken(req: Request) { const value = req.headers.get("x-petition-owner") || ""; return /^[a-zA-Z0-9-]{20,80}$/.test(value) ? value : ""; }
function ext(type: string) { return type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : "pdf"; }
function validBytes(type: string, b: Uint8Array) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0]===0x89 && b[1]===0x50 && b[2]===0x4e && b[3]===0x47;
  return new TextDecoder().decode(b.slice(0,5)) === "%PDF-";
}
async function owned(key: string, token: string, userId: string | null) {
  if (!/^petition-evidence\/[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(key)) return null;
  const obj = await bucket().head(key);
  if (!obj) return null;
  const meta = obj.customMetadata || {};
  if (userId ? meta.userId !== userId : meta.ownerToken !== token) return null;
  return obj;
}
export async function POST(req: NextRequest) {
  const token = ownerToken(req);
  if (!token) return json({ ok:false, error:"Güvenli yükleme anahtarı geçersiz." },400);
  const user = await currentUser().catch(()=>null);
  const form = await req.formData().catch(()=>null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ok:false,error:"Dosya bulunamadı."},400);
  if (!allowed.has(file.type)) return json({ok:false,error:"Yalnızca JPG, PNG veya PDF kabul edilir."},415);
  if (file.size <= 0 || file.size > MAX_FILE) return json({ok:false,error:"Her dosya en fazla 5 MB olabilir."},413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validBytes(file.type,bytes)) return json({ok:false,error:"Dosyanın içeriği uzantı veya türüyle eşleşmiyor."},415);
  const existing = await bucket().list({ prefix:"petition-evidence/", limit:1000, include:["customMetadata"] });
  const ownerObjects = existing.objects.filter(o => user ? o.customMetadata?.userId===user.id : o.customMetadata?.ownerToken===token);
  if (ownerObjects.length >= 5) return json({ok:false,error:"En fazla 5 belge yükleyebilirsiniz."},400);
  const total = ownerObjects.reduce((n,o)=>n+o.size,0);
  if (total + bytes.length > MAX_TOTAL) return json({ok:false,error:"Belgelerin toplam boyutu 10 MB'ı aşamaz."},413);
  const key = "petition-evidence/" + randomUUID() + "." + ext(file.type);
  const safeName = file.name.replace(/[\\/\r\n\u0000-\u001f]/g,"_").slice(0,160) || ("belge."+ext(file.type));
  await bucket().put(key,bytes,{httpMetadata:{contentType:file.type,cacheControl:"private, no-store"},customMetadata:{ownerToken:token,userId:user?.id||"",originalName:safeName}});
  return json({ok:true,key,name:safeName,size:bytes.length,type:file.type});
}
export async function DELETE(req: NextRequest) {
  const token = ownerToken(req);
  if (!token) return json({ok:false,error:"Güvenli yükleme anahtarı geçersiz."},400);
  const user = await currentUser().catch(()=>null);
  const body: unknown = await req.json().catch(()=>({}));
  const bodyRecord = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const key = typeof bodyRecord.key === "string" ? bodyRecord.key : "";
  const obj = await owned(key,token,user?.id||null);
  if (!obj) return json({ok:false,error:"Belge bulunamadı veya erişim izniniz yok."},404);
  await bucket().delete(key);
  return json({ok:true});
}
