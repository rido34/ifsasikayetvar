import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sessionUserRaw, userCompanyId, rateLimitRaw } from "@/lib/rawdb";
import { putUpload, uploadsEnabled } from "@/lib/storage";
import { randomName } from "@/lib/media";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request) {
 try {
  if(!uploadsEnabled()) return json({error:"Dosya yükleme şu anda kullanılamıyor."},503);
  const user=await sessionUserRaw(req); if(!user) return json({error:"Giriş yapmalısınız."},401);
  if(user.role==="ADMIN") return json({error:"Yönetici hesabıyla firma reklamı gönderilemez."},403);
  const companyId=await userCompanyId(user.id); if(!companyId) return json({error:"Onaylı firma hesabı gerekli."},403);
  const limited=await rateLimitRaw("Reklam başvuru sınırına ulaştınız.","company-ad:"+user.id,5,3600); if(limited) return json({error:limited},429);
  const form=await req.formData();
  const platform=String(form.get("platform")||""); const placement=String(form.get("placement")||"").trim().slice(0,80);
  const title=String(form.get("title")||"").trim().slice(0,100); const bodyText=String(form.get("bodyText")||"").trim().slice(0,500);
  const targetUrl=String(form.get("targetUrl")||"").trim().slice(0,500); const file=form.get("media");
  const allowedSlots=["global-left","global-right","home-top","home-middle","home-bottom","packages-top","packages-bottom","contact-bottom","help-bottom","legal-bottom"];
  if(!["WEBSITE","INSTAGRAM","FACEBOOK","TIKTOK","YOUTUBE"].includes(platform)||!allowedSlots.includes(placement)||!title||!bodyText||!/^https:\/\//i.test(targetUrl)||!(file instanceof File)) return json({error:"Tüm alanları doldurun, https bağlantısı ve görsel/video ekleyin."},400);
  if(file.size<1||file.size>20*1024*1024) return json({error:"Dosya en fazla 20 MB olabilir."},413);
  const imageTypes=["image/jpeg","image/png","image/webp"]; const videoTypes=["video/mp4","video/webm","video/quicktime"];
  if(!imageTypes.includes(file.type)&&!videoTypes.includes(file.type)) return json({error:"JPG, PNG, WEBP, MP4, MOV veya WEBM yükleyin."},415);
  const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov" } as Record<string,string>)[file.type];
  const name=randomName(ext); const bytes=await file.arrayBuffer(); await putUpload(name,new Uint8Array(bytes),file.type);
  const db=(getCloudflareContext().env as unknown as {DB:D1Database}).DB; const now=new Date().toISOString();
  const id="ca"+crypto.randomUUID().replace(/-/g,"");
  await db.prepare(`INSERT INTO "CompanyAdRequest" ("id","companyId","userId","platform","placement","title","bodyText","targetUrl","mediaType","mediaKey","status","createdAt","updatedAt") VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,'PENDING',?11,?11)`).bind(id,companyId,user.id,platform,placement,title,bodyText,targetUrl,imageTypes.includes(file.type)?"IMAGE":"VIDEO",name,now).run();
  return json({ok:true,id},201);
 } catch { return json({error:"Başvuru kaydedilemedi. Lütfen tekrar deneyin."},500); }
}
