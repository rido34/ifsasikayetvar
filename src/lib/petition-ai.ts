import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/lib/env";
import type { PetitionInput, PetitionSections } from "@/lib/petition";

type AIResult = Required<Pick<PetitionSections, "subject" | "facts" | "legalGrounds" | "request">> & Pick<PetitionSections, "evidence">;

const SYSTEM = `Sen Türkiye'de tüketici başvuruları için dilekçe taslağı yapılandıran bir asistansın.
UYDURMA YASAĞI: Kullanıcının verdiği metinde bulunmayan olay, tarih, tutar, belge, kişi, firma beyanı veya kanıt ekleme. Bilinmeyen alanları boş bırak.
Resmî, kesin ve sade Türkçe kullan. Argo, emoji ve ünlem kullanma. facts alanı kronolojik 2-8 madde olmalı. Hukuki dayanakta yalnızca kullanıcının talep ettiği mevzuat kapsamını aşmadan 6502 sayılı Kanun'a genel atıf yap; madde uydurma.
Yanıt SADECE geçerli JSON olsun ve şu şemayı izlesin: {"subject":"string","facts":["string"],"legalGrounds":"string","request":"string","evidence":["string"]}. JSON dışında hiçbir metin yazma.`;

function parseObject(raw: string): AIResult | null {
  try {
    const parsed = JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, ""));
    if (!parsed || typeof parsed !== "object" || typeof parsed.subject !== "string" || !Array.isArray(parsed.facts) || typeof parsed.legalGrounds !== "string" || typeof parsed.request !== "string") return null;
    const facts = parsed.facts.filter((v: unknown): v is string => typeof v === "string").slice(0, 8);
    if (facts.length < 2) return null;
    return { subject: parsed.subject, facts, legalGrounds: parsed.legalGrounds, request: parsed.request, evidence: Array.isArray(parsed.evidence) ? parsed.evidence.filter((v: unknown): v is string => typeof v === "string") : undefined };
  } catch { return null; }
}

async function callModel(messages: { role: string; content: string }[]): Promise<string | null> {
  const base = env("AI_BASE_URL");
  const key = env("AI_API_KEY");
  if (base && key) {
    const url = base.replace(/\/$/, "").endsWith("/chat/completions") ? base : base.replace(/\/$/, "") + "/chat/completions";
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env("AI_MODEL") || "gpt-4o-mini", messages, temperature: 0.1, max_tokens: 1600 }),
    });
    if (!response.ok) throw new Error(`AI sağlayıcısı ${response.status}`);
    const data = await response.json() as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? null;
  }

  try {
    const binding = (getCloudflareContext().env as unknown as { AI?: { run: (model: string, args: unknown) => Promise<unknown> } }).AI;
    if (!binding) return null;
    const result = await binding.run("@cf/meta/llama-3.1-8b-instruct", { messages, temperature: 0.1, max_tokens: 1600 }) as { response?: string };
    return result.response ?? null;
  } catch { return null; }
}

export async function structureWithAI(input: PetitionInput, _env?: unknown): Promise<AIResult | null> {
  const hasOpenAI = !!(env("AI_BASE_URL") && env("AI_API_KEY"));
  let hasWorkersAI = false;
  try { hasWorkersAI = !!(getCloudflareContext().env as unknown as { AI?: unknown }).AI; } catch {}
  if (!hasOpenAI && !hasWorkersAI) return null;

  const source = JSON.stringify({
    subject: input.subject, story: input.story, companyName: input.companyName,
    companyAddress: input.companyAddress, amount: input.amount, purchaseDate: input.purchaseDate,
    referenceNo: input.referenceNo, requestType: input.requestType, evidence: input.evidence ?? [],
  });
  try {
    const draftText = await callModel([{ role: "system", content: SYSTEM }, { role: "user", content: source }]);
    if (!draftText) return null;
    const draft = parseObject(draftText);
    if (!draft) return null;

    const auditPrompt = `Aşağıdaki taslağı kullanıcının ham anlatımıyla karşılaştır. Ham metinde açıkça bulunmayan her olayı, tarihi, tutarı, belgeyi veya iddiayı çıkar. Sadece desteklenen olguları koru. Facts 2-8 kronolojik madde olsun; yeterli olgu yoksa mevcut olguları tekrar etmeden yalnızca desteklenen maddeleri yaz. SADECE aynı JSON şemasında geçerli JSON döndür.\nHAM GİRDİ:\n${source}\nTASLAK:\n${JSON.stringify(draft)}`;
    const auditedText = await callModel([{ role: "system", content: SYSTEM }, { role: "user", content: auditPrompt }]);
    const audited = auditedText ? parseObject(auditedText) : null;
    return audited ?? draft;
  } catch {
    return null;
  }
}
