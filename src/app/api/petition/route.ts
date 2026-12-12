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
import { slugify } from "@/lib/util";

const REQUEST_TYPES: PetitionRequestType[] = ["refund", "replace", "repair", "price_reduction", "other"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
function validInput(value: unknown): value is PetitionInput {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return !!text(v.fullName) && !!text(v.address) && !!text(v.phone) && emailPattern.test(text(v.email)) &&
    !!text(v.companyName) && !!text(v.subject) && text(v.story).length >= 30 && !!text(v.city) &&
    REQUEST_TYPES.includes(v.requestType as PetitionRequestType);
}
async function guestSubmissionUserId(): Promise<string> {
  const email = "guest-submissions@guest.ifsasikayetvar.invalid";
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;
  try {
    return (await db.user.create({ data: { email, name: "Üyeliksiz Gönderimler", passwordHash: "disabled$guest-system" }, select: { id: true } })).id;
  } catch {
    const raced = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (raced) return raced.id;
    throw new Error("Misafir kullanıcı oluşturulamadı");
  }
}
async function saveComplaint(input: PetitionInput, petition: string) {
  try {
    const user = await currentUser().catch(() => null);
    const { ip, userAgent } = await clientInfo();
    const category = await db.category.findFirst({ orderBy: { sortOrder: "asc" } });
    if (!category) return false;
    const normalized = normalizeTr(input.companyName);
    let company = await db.company.findFirst({ where: { nameNorm: normalized } });
    if (!company) {
      const placeholder = await db.company.findUnique({ where: { slug: "misafir-firma-onay-bekliyor" } });
      company = placeholder ?? await db.company.create({
        data: { name: "Onay Bekleyen Firma Başvuruları", nameNorm: "onay bekleyen firma basvurulari", slug: "misafir-firma-onay-bekliyor" },
      });
    }
    const userId = user?.id ?? await guestSubmissionUserId();
    await db.complaint.create({ data: {
      title: input.subject, body: petition, searchText: normalizeTr(input.subject + " " + petition),
      companyId: company.id, categoryId: category.id, userId, status: "PENDING", piiMasked: true,
      ip, userAgent, anonymous: !user, guestSubmission: !user,
      guestName: !user ? input.fullName : null, guestEmail: !user ? input.email : null,
      guestCompanyName: !user ? input.companyName : null,
    } });
    return true;
  } catch (error) {
    console.error("[petition] şikayet kaydı oluşturulamadı", error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Geçerli bir JSON isteği gönderin." }, { status: 400 }); }
  if (!validInput(raw)) return NextResponse.json({ ok: false, error: "Ad soyad, adres, telefon, geçerli e-posta, firma, konu, il/ilçe ve en az 30 karakterlik açıklama zorunludur." }, { status: 400 });
  const input: PetitionInput = {
    ...raw, fullName: text(raw.fullName), tckn: text(raw.tckn), address: text(raw.address),
    phone: text(raw.phone), email: text(raw.email), companyName: text(raw.companyName),
    companyAddress: text(raw.companyAddress), subject: text(raw.subject), story: text(raw.story),
    city: text(raw.city), referenceNo: text(raw.referenceNo),
    amount: text(raw.amount), evidence: Array.isArray(raw.evidence) ? raw.evidence.filter((v): v is string => typeof v === "string").slice(0, 20) : [],
  };
  let sections = null, aiUsed = false;
  try {
    const aiResult = await Promise.race([structureWithAI(input), new Promise<null>(resolve => setTimeout(() => resolve(null), 12_000))]);
    if (aiResult) { sections = aiResult; aiUsed = true; }
  } catch { sections = null; }
  const petition = buildPetition(input, sections ?? undefined);
  const pdf = await buildPetitionPdf(petition);
  let pdfBase64: string | undefined;
  if (pdf) {
    let binary = "";
    for (let i = 0; i < pdf.length; i += 0x8000) binary += String.fromCharCode(...pdf.subarray(i, i + 0x8000));
    pdfBase64 = btoa(binary);
  }
  const attachments = pdfBase64 ? [{ name: "sikayet-dilekcesi.pdf", content: pdfBase64 }] : undefined;
  const html = petitionToHtml(petition);
  const subject = "Tüketici Hakem Heyeti dilekçe taslağınız";
  const supportText = [
    "Yeni dilekçe oluşturuldu.", "", "Başvurucu bilgileri:",
    `Ad Soyad: ${input.fullName}`, `E-posta: ${input.email}`, `Telefon: ${input.phone}`,
    `Firma: ${input.companyName}`, `Talep tutarı: ${text(input.amount) || "Belirtilmedi"}`,
    `İl/İlçe: ${input.city}`, "", "Dilekçe:", petition,
  ].join("\n");
  const [userMailResult, supportMailed] = await Promise.all([
    sendMailDetailed(input.email, subject, petition, { html, attachments, force: true }),
    sendMail(SUPPORT_EMAIL, `Yeni dilekçe: ${input.fullName}`, supportText, { html, attachments, force: true }),
  ]);
  await saveComplaint(input, petition);
  return NextResponse.json({
    ok: true, petition, aiUsed, mailed: userMailResult.ok,
    mailError: userMailResult.ok ? null : userMailResult.error ?? "E-posta gönderimi başarısız oldu.",
    supportMailed,
    notice: userMailResult.ok ? "Dilekçeniz e-posta adresinize gönderildi." : "Dilekçe hazırlandı ancak e-posta gönderilemedi. Metni bu sayfadan kullanabilirsiniz.",
  });
}
