import { getCloudflareContext } from "@opennextjs/cloudflare";
import { debitCompanyWallet, refundCompanyWalletDebit } from "@/lib/company-wallet";
type Row = Record<string, unknown>;
function database() { return (getCloudflareContext().env as unknown as { DB: D1Database }).DB; }
export async function listCompanyAdRequests() {
 const db=database();
 const rows=await db.prepare(`SELECT a.*, c.name AS companyName FROM "CompanyAdRequest" a LEFT JOIN "Company" c ON c.id=a.companyId ORDER BY CASE a.status WHEN 'PENDING' THEN 0 ELSE 1 END, a.createdAt DESC LIMIT 300`).all<Row>();
 return rows.results.map(r=>({id:String(r.id),companyId:String(r.companyId),companyName:String(r.companyName||"Firma"),platform:String(r.platform),placement:String(r.placement),title:String(r.title),bodyText:String(r.bodyText),targetUrl:String(r.targetUrl),mediaType:String(r.mediaType),mediaKey:String(r.mediaKey),durationDays:Number(r.durationDays||1),status:String(r.status),adminNote:r.adminNote?String(r.adminNote):"",createdAt:String(r.createdAt)}));
}
/** Append a campaign with optimistic compare-and-swap so concurrent approvals cannot overwrite each other. */
async function appendCampaign(db: D1Database, campaign: Record<string, unknown>, requestId: string) {
 const key = "ad:campaigns";
 for (let attempt = 0; attempt < 8; attempt++) {
  const current = await db.prepare('SELECT "value" FROM "Setting" WHERE "key"=?1').bind(key).first<{ value: string }>();
  let list: Record<string, unknown>[] = [];
  try {
   const parsed: unknown = JSON.parse(current?.value || "[]");
   if (Array.isArray(parsed)) list = parsed as Record<string, unknown>[];
  } catch {
   throw new Error("Reklam kampanyaları ayarı okunamadı; kayıt güvenlik için durduruldu.");
  }
  if (list.some((item) => item.companyAdRequestId === requestId)) {
   throw new Error("Bu reklam zaten yayınlanmış.");
  }
  const nextValue = JSON.stringify([...list, campaign].slice(-300));
  const result = current
   ? await db.prepare('UPDATE "Setting" SET "value"=?2 WHERE "key"=?1 AND "value"=?3')
      .bind(key, nextValue, current.value).run()
   : await db.prepare('INSERT INTO "Setting" ("key","value") VALUES (?1,?2) ON CONFLICT("key") DO NOTHING')
      .bind(key, nextValue).run();
  if (Number(result.meta.changes || 0) === 1) return;
 }
 throw new Error("Reklam listesi yoğun kullanılıyor. Lütfen tekrar deneyin.");
}
export async function changeCompanyAdStatus(id:string,status:"APPROVED"|"REJECTED",note:string,actorId:string) {
 const db=database(); const now=new Date().toISOString();
 const request=await db.prepare(`SELECT * FROM "CompanyAdRequest" WHERE "id"=?1 AND "status"='PENDING'`).bind(id).first<Row>();
 if(!request) return false;
 const claimed=await db.prepare(`UPDATE "CompanyAdRequest" SET "status"=?2,"adminNote"=?3,"updatedAt"=?4 WHERE "id"=?1 AND "status"='PENDING'`).bind(id,status,note||null,now).run();
 if(Number(claimed.meta.changes||0)===0) return false;
 let charged=0;
 try {
  if(status==="APPROVED" && request.platform==="WEBSITE") {
   const slots=new Set(["global-left","global-right","home-top","home-middle","home-bottom","packages-top","packages-bottom","contact-bottom","help-bottom","legal-bottom"]);
   const slot=String(request.placement); if(!slots.has(slot)) throw new Error("Geçersiz reklam alanı");
   const days=Number(request.durationDays||1);
   if(!Number.isInteger(days)||days<1||days>365) throw new Error("Reklam süresi geçersiz.");
   const price=await db.prepare('SELECT "pricePerDayKurus" FROM "AdPlacementPrice" WHERE "placement"=?1').bind(slot).first<Row>();
   const daily=Number(price?.pricePerDayKurus||0);
   if(!Number.isSafeInteger(daily)||daily<0) throw new Error("Reklam alanı fiyatı geçersiz.");
   charged=daily*days;
   if(!Number.isSafeInteger(charged)) throw new Error("Reklam tutarı sınırı aşıyor.");
   if(charged>0) await debitCompanyWallet({companyId:String(request.companyId),amountKurus:charged,campaignId:id,description:`Reklam yayını: ${String(request.title)} (${days} gün)`,actorId});
   const start=new Date(); const end=new Date(start.getTime()+days*86400000);
   const mediaType=request.mediaType==="VIDEO"?"video":"image";
   const campaign={id:"ac"+crypto.randomUUID().replace(/-/g,""),companyAdRequestId:id,slot,title:String(request.title),bodyText:String(request.bodyText),imageUrl:mediaType==="image"?"/api/reklam-gorsel/"+String(request.mediaKey):"",videoUrl:mediaType==="video"?"/api/reklam-video/"+String(request.mediaKey):"",targetUrl:String(request.targetUrl),mediaType,priority:50,startAt:start.toISOString(),endAt:end.toISOString(),enabled:true,createdAt:now};
   await appendCampaign(db,campaign,id);
   await db.prepare(`UPDATE "CompanyAdRequest" SET "startAt"=?2,"endAt"=?3 WHERE "id"=?1`).bind(id,start.toISOString(),end.toISOString()).run();
  }
 } catch(error) {
  if(charged>0) {
   try { await refundCompanyWalletDebit({companyId:String(request.companyId),amountKurus:charged,referenceId:id,actorId,description:"Reklam yayını başarısız olduğu için otomatik iade"}); } catch { /* preserve the original failure; ledger can be reconciled by admin */ }
  }
  await db.prepare(`UPDATE "CompanyAdRequest" SET "status"='PENDING',"adminNote"=?2,"updatedAt"=?3 WHERE "id"=?1 AND "status"='APPROVED'`).bind(id,"Yayın oluşturulamadı: "+(error instanceof Error?error.message:"Bilinmeyen hata"),new Date().toISOString()).run();
  throw error;
 }
 return true;
}
export async function listCompanyOwnAds(companyId:string) {
 const rows=await database().prepare(`SELECT "id","platform","placement","title","status","createdAt","adminNote","durationDays","startAt","endAt" FROM "CompanyAdRequest" WHERE "companyId"=?1 ORDER BY "createdAt" DESC LIMIT 50`).bind(companyId).all<Row>();
 return rows.results.map(r=>({id:String(r.id),platform:String(r.platform),placement:String(r.placement),title:String(r.title),status:String(r.status),createdAt:String(r.createdAt),adminNote:r.adminNote?String(r.adminNote):"",durationDays:Number(r.durationDays||1),startAt:r.startAt?String(r.startAt):"",endAt:r.endAt?String(r.endAt):""}));
}