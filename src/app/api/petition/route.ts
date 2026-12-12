import { NextRequest, NextResponse } from "next/server";
import { adminNotifyEmail } from "@/config/site";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { buildPetition, type PetitionInput, type PetitionRequestType } from "@/lib/petition";
import { structureWithAI } from "@/lib/petition-ai";

export const runtime = "edge";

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

export async function POST(request: NextRequest) {
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Geçerli bir JSON isteği gönderin." }, { status: 400 }); }
  if (!validInput(raw)) return NextResponse.json({ ok: false, error: "Ad soyad, adres, telefon, geçerli e-posta, firma, konu, il/ilçe ve en az 30 karakterlik açıklama zorunludur." }, { status: 400 });

  const input: PetitionInput = {
    ...raw,
    fullName: text(raw.fullName), tckn: text(raw.tckn), address: text(raw.address),
    phone: text(raw.phone), email: text(raw.email), companyName: text(raw.companyName),
    companyAddress: text(raw.companyAddress), subject: text(raw.subject), story: text(raw.story),
    city: text(raw.city), referenceNo: text(raw.referenceNo),
    evidence: Array.isArray(raw.evidence) ? raw.evidence.filter((v): v is string => typeof v === "string").slice(0, 20) : [],
  };

  let sections = null;
  let aiUsed = false;
  try {
    const aiResult = await Promise.race([
      structureWithAI(input),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 12_000)),
    ]);
    if (aiResult) { sections = aiResult; aiUsed = true; }
  } catch { sections = null; }

  const petition = buildPetition(input, sections ?? undefined);
  const subject = "Tüketici Hakem Heyeti dilekçe taslağınız";
  const reportEmail = env("REPORT_EMAIL") || adminNotifyEmail();
  const [userMailed, reportMailed] = await Promise.all([
    sendMail(input.email, subject, petition),
    reportEmail && reportEmail.toLowerCase() !== input.email.toLowerCase()
      ? sendMail(reportEmail, `Yeni dilekçe taslağı: ${input.fullName}`, `Başvuru sahibi: ${input.fullName}\nE-posta: ${input.email}\n\n${petition}`)
      : Promise.resolve(false),
  ]);
  const mailed = userMailed;
  const notice = mailed
    ? "Dilekçe e-posta adresinize gönderildi. Lütfen gelen kutunuzu ve gereksiz e-posta klasörünü kontrol edin."
    : "Dilekçe hazırlandı; e-posta gönderimi şu anda yapılamadı. Metni bu sayfadan kopyalayabilir veya indirebilirsiniz.";
  return NextResponse.json({ ok: true, petition, aiUsed, mailed, reportMailed, notice });
}
