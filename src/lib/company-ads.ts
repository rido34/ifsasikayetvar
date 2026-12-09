import { getCloudflareContext } from "@opennextjs/cloudflare";
type Row = Record<string, unknown>;
function database() { return (getCloudflareContext().env as unknown as { DB: D1Database }).DB; }
export async function listCompanyAdRequests() {
 const db=database();
 const rows=await db.prepare(`SELECT a.*, c.name AS companyName FROM "CompanyAdRequest" a LEFT JOIN "Company" c ON c.id=a.companyId ORDER BY CASE a.status WHEN 'PENDING' THEN 0 ELSE 1 END, a.createdAt DESC LIMIT 300`).all<Row>();
 return rows.results.map(r=>({id:String(r.id),companyId:String(r.companyId),companyName:String(r.companyName||"Firma"),platform:String(r.platform),placement:String(r.placement),title:String(r.title),bodyText:String(r.bodyText),targetUrl:String(r.targetUrl),mediaType:String(r.mediaType),mediaKey:String(r.mediaKey),status:String(r.status),adminNote:r.adminNote?String(r.adminNote):"",createdAt:String(r.createdAt)}));
}
export async function changeCompanyAdStatus(id:string,status:"APPROVED"|"REJECTED",note:string) {
 const db=database(); const now=new Date().toISOString();
 const request=await db.prepare(`SELECT * FROM "CompanyAdRequest" WHERE "id"=?1 AND "status"='PENDING'`).bind(id).first<Row>();
 if(!request) return false;
 // Claim the pending request before side effects: concurrent admin clicks cannot publish it twice.
 const claimed=await db.prepare(`UPDATE "CompanyAdRequest" SET "status"=?2,"adminNote"=?3,"updatedAt"=?4 WHERE "id"=?1 AND "status"='PENDING'`).bind(id,status,note||null,now).run();
 if(Number(claimed.meta.changes||0)===0) return false;
 if(status==="APPROVED" && request.platform==="WEBSITE") {
  try {
   const slots=new Set(["global-left","global-right","home-top","home-middle","home-bottom","packages-top","packages-bottom","contact-bottom","help-bottom","legal-bottom"]);
   const slot=String(request.placement); if(!slots.has(slot)) throw new Error("Geçersiz reklam alanı");
   const key="ad:campaigns";
   const current=await db.prepare('SELECT "value" FROM "Setting" WHERE "key"=?1').bind(key).first<{value:string}>();
   let list:Record<string,unknown>[]=[]; try{list=JSON.parse(current?.value||"[]");if(!Array.isArray(list))list=[];}catch{}
   const mediaType=request.mediaType==="VIDEO"?"video":"image";
   const campaign={id:"ac"+crypto.randomUUID().replace(/-/g,""),slot,title:String(request.title),bodyText:String(request.bodyText),imageUrl:mediaType==="image"?"/api/reklam-gorsel/"+String(request.mediaKey):"",videoUrl:mediaType==="video"?"/api/reklam-video/"+String(request.mediaKey):"",targetUrl:String(request.targetUrl),mediaType,priority:50,startAt:null,endAt:null,enabled:true,createdAt:now};
   list.push(campaign);
   const value=JSON.stringify(list.slice(-300));
   await db.prepare('INSERT INTO "Setting" ("key","value") VALUES (?1,?2) ON CONFLICT("key") DO UPDATE SET "value"=excluded."value"').bind(key,value).run();
  } catch(error) {
   // Do not leave an approved-but-unpublished website ad if campaign creation fails.
   await db.prepare(`UPDATE "CompanyAdRequest" SET "status"='PENDING',"adminNote"=?2,"updatedAt"=?3 WHERE "id"=?1 AND "status"='APPROVED'`).bind(id,"Yayın oluşturulamadı: "+(error instanceof Error?error.message:"Bilinmeyen hata"),new Date().toISOString()).run();
   throw error;
  }
 }
 return true;
}

export async function listCompanyOwnAds(companyId:string) {
 const rows=await database().prepare(`SELECT "id","platform","placement","title","status","createdAt","adminNote" FROM "CompanyAdRequest" WHERE "companyId"=?1 ORDER BY "createdAt" DESC LIMIT 50`).bind(companyId).all<Row>();
 return rows.results.map(r=>({id:String(r.id),platform:String(r.platform),placement:String(r.placement),title:String(r.title),status:String(r.status),createdAt:String(r.createdAt),adminNote:r.adminNote?String(r.adminNote):""}));
}