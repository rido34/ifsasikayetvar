import { getCloudflareContext } from "@opennextjs/cloudflare";
type Row = Record<string, unknown>;
function database() { return (getCloudflareContext().env as unknown as { DB: D1Database }).DB; }
export async function listCompanyAdRequests(status?: string) {
 const db=database();
 const rows=await db.prepare(`SELECT a.*, c.name AS companyName FROM "CompanyAdRequest" a LEFT JOIN "Company" c ON c.id=a.companyId ${status==="PENDING"?"WHERE a.status='PENDING'":""} ORDER BY CASE a.status WHEN 'PENDING' THEN 0 ELSE 1 END, a.createdAt DESC LIMIT 300`).all<Row>();
 return rows.results.map(r=>({id:String(r.id),companyId:String(r.companyId),companyName:String(r.companyName||"Firma"),platform:String(r.platform),placement:String(r.placement),title:String(r.title),bodyText:String(r.bodyText),targetUrl:String(r.targetUrl),mediaType:String(r.mediaType),mediaKey:String(r.mediaKey),status:String(r.status),adminNote:r.adminNote?String(r.adminNote):"",createdAt:String(r.createdAt)}));
}
export async function changeCompanyAdStatus(id:string,status:"APPROVED"|"REJECTED",note:string) {
 const db=database(); const now=new Date().toISOString();
 const result=await db.prepare(`UPDATE "CompanyAdRequest" SET "status"=?2,"adminNote"=?3,"updatedAt"=?4 WHERE "id"=?1 AND "status"='PENDING'`).bind(id,status,note||null,now).run();
 return Number(result.meta.changes||0)>0;
}
