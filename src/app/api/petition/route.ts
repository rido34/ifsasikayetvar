import { NextRequest, NextResponse } from "next/server";
import { SUPPORT_EMAIL } from "@/config/site";
import { sendMail, sendMailDetailed } from "@/lib/mail";
import { buildPetition, petitionToHtml, type PetitionInput, type PetitionRequestType } from "@/lib/petition";
import { buildPetitionPdf } from "@/lib/petition-pdf";
import { structureWithAI } from "@/lib/petition-ai";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { clientInfo } from "@/lib/request";
import { normalizeTr } from "@/lib/search";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const REQUEST_TYPES: PetitionRequestType[] = ["refund", "replace", "repair", "price_reduction", "other"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const tcknPattern = /^\d{11}$/;
const phonePattern = /^\d{10,}$/;
function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
function validInput(value: unknown): value is PetitionInput {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  const amount = text(v.amount);
  return !!text(v.fullName) && tcknPattern.test(text(v.tckn)) && !!text(v.address) &&
    phonePattern.test(text(v.phone)) && emailPattern.test(text(v.email)) &&
    !!text(v.companyName) && !!text(v.subject) && text(v.story).length >= 30 && !!text(v.city) &&
    (!amount || (Number(amount.replace(",", ".")) > 0 && Number.isFinite(Number(amount.replace(",", "."))))) &&
    REQUEST_TYPES.includes(v.requestType as PetitionRequestType);
}
async function guestSubmissionUserId(): Promise<string> {
  const email = "guest-submissions@guest.ifsasikayetvar.invalid";
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;
  try { return (await db.user.create({ data: { email, name: "Üyeliksiz Gönderimler", passwordHash: "disabled$guest-system" }, select: { id: true } })).id; }
  catch { const raced = await db.user.findUnique({ where: { email }, select: { id: true } }); if (raced) return raced.id; throw new Error("Misafir kullanıcı oluşturulamadı"); }
}
async function saveComplaint(input: PetitionInput, petition: string) {
  try {
    const user = await currentUser().catch(() => null);
    const { ip, userAgent } = await clientInfo();
    const category = await db.category.findFirst({ orderBy: { sortOrder: "asc" } });
    if (!category) return false;
    const normalized = normalizeTr(input.companyName);
    let company = await db.company.findFirst({ where: { nameNorm: normalized } });
    if (!company) company = await db.company.findUnique({ where: { slug: "misafir-firma-onay-bekliyor" } }) ?? await db.company.create({ data: { name: "Onay Bekleyen Firma Başvuruları", nameNorm: "onay bekleyen firma basvurulari", slug: "misafir-firma-onay-bekliyor" } });
    const userId = user?.id ?? await guestSubmissionUserId();
    await db.complaint.create({ data: { title: input.subject, body: petition, searchText: normalizeTr(input.subject + " " + petition), companyId: company.id, categoryId: category.id, userId, status: "PENDING", piiMasked: true, ip, userAgent, anonymous: !user, guestSubmission: !user, guestName: !user ? input.fullName : null, guestEmail: !user ? input.email : null, guestCompanyName: !user ? input.companyName : null } });
    return true;
  } catch (error) { console.error("[petition] şikayet kaydı oluşturulamadı", error); return false; }
}
function bucket(): R2Bucket { return (getCloudflareContext().env as unknown as { UPLOADS: R2Bucket }).UPLOADS; }
function ownerToken(req: Request) { const value = req.headers.get("x-petition-owner") || ""; return /^[a-zA-Z0-9-]{20,80}$/.test(value) ? value : ""; }

export async function POST(request: NextRequest) {
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Geçerli bir JSON isteği gönderin." }, { status: 400 }); }
  if (!validInput(raw)) return NextResponse.json({ ok: false, error: "Ad soyad, 11 haneli T.C. kimlik no, telefon, geçerli e-posta, firma, konu, il/ilçe ve en az 30 karakterlik açıklama zorunludur. Tutar girildiyse 0'dan büyük olmalıdır." }, { status: 400 });
  const input: PetitionInput = { ...raw, fullName:text(raw.fullName), tckn:text(raw.tckn), address:text(raw.address), phone:text(raw.phone), email:text(raw.email), companyName:text(raw.companyName), companyAddress:text(raw.companyAddress), subject:text(raw.subject), story:text(raw.story), city:text(raw.city), referenceNo:text(raw.referenceNo), amount:text(raw.amount), evidence:Array.isArray(raw.evidence)?raw.evidence.filter((v):v is string=>typeof v==="string").slice(0,5):[] };
  const user = await currentUser().catch(()=>null);
  const token = ownerToken(request);
  const rawRecord = raw as Record<string, unknown>;
  const rawEvidenceFiles = rawRecord.evidenceFiles;
  const keys = Array.isArray(rawEvidenceFiles) ? rawEvidenceFiles.filter((v: unknown): v is string => typeof v === "string").slice(0, 5) : [];
  if (keys.length !== input.evidence?.length || (keys.length && !token)) return NextResponse.json({ok:false,error:"Ek belgeler doğrulanamadı."},{status:400});
  const objects: {key:string;name:string;bytes:Uint8Array;type:string}[] = [];
  let evidenceBytes = 0;
  for (const key of keys) {
    if (!/^petition-evidence\/[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(key)) return NextResponse.json({ok:false,error:"Belge anahtarı geçersiz."},{status:400});
    const object = await bucket().get(key);
    if (!object) return NextResponse.json({ok:false,error:"Yüklenen belgelerden biri bulunamadı."},{status:400});
    const meta = object.customMetadata || {};
    if (user ? meta.userId !== user.id : meta.ownerToken !== token) return NextResponse.json({ok:false,error:"Belgeye erişim izniniz yok."},{status:403});
    evidenceBytes += object.size;
    if (evidenceBytes > 10*1024*1024) return NextResponse.json({ok:false,error:"Belgelerin toplamı 10 MB'ı aşamaz."},{status:413});
    const bytes = new Uint8Array(await object.arrayBuffer());
    objects.push({key,name:meta.originalName||input.evidence?.[objects.length]||"belge",bytes,type:object.httpMetadata?.contentType||"application/octet-stream"});
  }
  const evidenceNames = objects.map((o,i)=>`${i+1}. ${o.name}`);
  input.evidence = evidenceNames;
  let sections = null;
  try { sections = await Promise.race([structureWithAI(input), new Promise<null>(resolve=>setTimeout(()=>resolve(null),12000))]); } catch { sections = null; }
  const petition = buildPetition(input, sections ?? undefined);
  const pdf = await buildPetitionPdf(petition);
  const attachments: {name:string;content:string}[] = [];
  if (pdf) { let binary=""; for(let i=0;i<pdf.length;i+=0x8000) binary+=String.fromCharCode(...pdf.subarray(i,i+0x8000)); attachments.push({name:"sikayet-dilekcesi.pdf",content:btoa(binary)}); }
  for (const item of objects) {
    let binary=""; for(let i=0;i<item.bytes.length;i+=0x8000) binary+=String.fromCharCode(...item.bytes.subarray(i,i+0x8000));
    attachments.push({name:item.name,content:btoa(binary)});
  }
  const attachmentBytes = attachments.reduce((n,a)=>n+Math.floor(a.content.length*3/4),0);
  if (attachmentBytes > 10*1024*1024) return NextResponse.json({ok:false,error:"E-posta eklerinin toplamı 10 MB sınırını aşıyor. Daha küçük belge yükleyin."},{status:413});
  const html = petitionToHtml(petition);
  const supportText = ["Yeni dilekçe oluşturuldu.","","Başvurucu bilgileri:",`Ad Soyad: ${input.fullName}`,`E-posta: ${input.email}`,`Telefon: ${input.phone}`,`Firma: ${input.companyName}`,`Talep tutarı: ${text(input.amount)||"Belirtilmedi"}`,`İl/İlçe: ${input.city}`,"","Dilekçe:",petition].join("\n");
  const [userMailResult,supportMailed] = await Promise.all([
    sendMailDetailed(input.email,"Tüketici Hakem Heyeti dilekçe taslağınız",petition,{html,attachments:attachments.length?attachments:undefined,force:true}),
    sendMail(SUPPORT_EMAIL,`Yeni dilekçe: ${input.fullName}`,supportText,{html,attachments:attachments.length?attachments:undefined,force:true})
  ]);
  await saveComplaint(input,petition);
  return NextResponse.json({ok:true,petition,mailed:userMailResult.ok,mailError:userMailResult.ok?null:userMailResult.error??"E-posta gönderimi başarısız oldu.",supportMailed,notice:userMailResult.ok?"Dilekçeniz e-posta adresinize gönderildi.":"Dilekçe hazırlandı ancak e-posta gönderilemedi. Metni bu sayfadan kullanabilirsiniz."});
}
