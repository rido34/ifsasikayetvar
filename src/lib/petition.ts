export type PetitionRequestType = "refund" | "replace" | "repair" | "price_reduction" | "other";

export type PetitionInput = {
  fullName: string;
  tckn?: string;
  address: string;
  phone: string;
  email: string;
  companyName: string;
  companyAddress?: string;
  subject: string;
  story: string;
  amount?: string | number;
  purchaseDate?: string;
  referenceNo?: string;
  requestType: PetitionRequestType;
  city: string;
  evidence?: string[];
};

export type PetitionSections = {
  subject?: string;
  facts?: string[];
  legalGrounds?: string;
  request?: string;
  evidence?: string[];
};

const clean = (value: unknown) => String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
const money = (value?: string | number) => {
  if (value === undefined || value === null || String(value).trim() === "") return "";
  const normalized = String(value).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) ? new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(number) + " TL" : clean(value);
};

function formalize(text: string) {
  return clean(text)
    .replace(/\bbozuk\b/gi, "ayıplı")
    .replace(/\barızalı\b/gi, "ayıplı")
    .replace(/cevap vermediler/gi, "tarafıma dönüş yapılmamıştır")
    .replace(/iade etmediler/gi, "bedel iadesi yapılmamıştır")
    .replace(/\s+/g, " ");
}

function splitFacts(story: string) {
  return formalize(story)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function defaultRequest(input: PetitionInput) {
  const amount = money(input.amount);
  const amountText = amount ? ` ${amount} tutarındaki bedelin` : " ödenen bedelin";
  switch (input.requestType) {
    case "refund": return `${amountText} tarafıma iadesine karar verilmesini saygılarımla arz ve talep ederim.`;
    case "replace": return "Ayıplı ürünün ayıpsız misli ile değiştirilmesine karar verilmesini saygılarımla arz ve talep ederim.";
    case "repair": return "Üründeki ayıbın ücretsiz giderilmesine karar verilmesini saygılarımla arz ve talep ederim.";
    case "price_reduction": return "Ayıp oranında satış bedelinden indirim yapılmasına karar verilmesini saygılarımla arz ve talep ederim.";
    default: return "Açıklanan uyuşmazlık kapsamında tüketici lehine uygun yasal işlemin yapılmasına ve talebimin değerlendirilmesine karar verilmesini saygılarımla arz ve talep ederim.";
  }
}

export function buildPetition(input: PetitionInput, sections?: PetitionSections): string {
  const facts = sections?.facts?.length ? sections.facts.map(formalize) : splitFacts(input.story);
  const evidence = sections?.evidence?.length ? sections.evidence : (input.evidence ?? []);
  const amount = money(input.amount);
  const subject = clean(sections?.subject || input.subject);
  const lines = [
    "T.C.",
    `${clean(input.city).toLocaleUpperCase("tr-TR")} TÜKETİCİ HAKEM HEYETİ BAŞKANLIĞI'NA`,
    "",
    "BAŞVURUCU",
    `Ad Soyad       : ${clean(input.fullName)}`,
    `T.C. Kimlik No : ${clean(input.tckn) || "Belirtilmemiş"}`,
    `Adres          : ${clean(input.address)}`,
    `Telefon        : ${clean(input.phone)}`,
    `E-posta        : ${clean(input.email)}`,
    "",
    "ŞİKAYET EDİLEN",
    `Firma          : ${clean(input.companyName)}`,
    `Adres          : ${clean(input.companyAddress) || "Belirtilmemiş"}`,
    "",
    "KONU",
    `${subject}${amount ? ` — Talep tutarı: ${amount}` : ""}`,
    "",
    "AÇIKLAMALAR",
    ...(input.purchaseDate ? [`Alışveriş tarihi: ${clean(input.purchaseDate)}.`] : []),
    ...(input.referenceNo ? [`Fatura / Sipariş No: ${clean(input.referenceNo)}.`] : []),
    ...facts.map((fact, index) => `${index + 1}. ${fact}`),
    "",
    "HUKUKİ SEBEPLER",
    clean(sections?.legalGrounds || "6502 sayılı Tüketicinin Korunması Hakkında Kanun'un uyuşmazlığın niteliğine göre md. 8, 11, 13-16, 48, 66 vd. hükümleri ve ilgili mevzuat."),
    "",
    "DELİLLER",
    ...(evidence.length ? evidence.map((item, index) => `${index + 1}. ${clean(item)}`) : ["1. Fatura / ödeme belgesi (varsa)", "2. Yazışmalar ve başvuru kayıtları (varsa)", "3. Diğer ilgili belgeler (varsa)"]),
    "",
    "SONUÇ VE İSTEM",
    clean(sections?.request || defaultRequest(input)),
    "",
    `Tarih: ${new Intl.DateTimeFormat("tr-TR").format(new Date())}`,
    `Ad Soyad: ${clean(input.fullName)}`,
    "İmza: ____________________",
    "",
    "EK: Varsa destekleyici belgeler."
  ];
  return lines.join("\n");
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function petitionToHtml(petition: string): string {
  return `<div style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a">
    <div style="max-width:760px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden">
      <div style="background:#111827;color:#fff;padding:18px 24px;font-size:18px;font-weight:700">Şikâyet Dilekçeniz Hazır</div>
      <div style="padding:22px 24px">
        <pre style="white-space:pre-wrap;overflow-wrap:anywhere;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px;font:13px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace">${escapeHtml(petition)}</pre>
        <p style="margin:18px 0 0;padding:12px;border-left:4px solid #dc2626;background:#fef2f2;color:#991b1b;font-size:13px">Bu dilekçe bir taslaktır. Göndermeden önce bilgilerinizi ve eklerinizi kontrol ediniz; hukuki danışmanlık niteliği taşımaz.</p>
      </div>
    </div>
  </div>`;
}
