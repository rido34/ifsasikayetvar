// Günlük site raporu: D1'den yalnızca SELECT, e-posta Cloudflare Email Routing "send_email" bağlamasıyla (REPORT_EMAIL).
// Bu modül Next/OpenNext'e BAĞLI DEĞİLDİR (env parametre olarak gelir); hem cron (worker/custom-worker.ts) hem yönetim ucu kullanır.
// EMAIL_ENABLED bayrağından bağımsızdır (o bayrak üye e-postaları içindir).

export const REPORT_TO = "ifsadolandiricisayfalar@gmail.com";
export const REPORT_FROM = "rapor@ifsasikayetvar.com";
export const REPORT_FROM_NAME = "İfşa Şikayetvar Rapor";
export const REPORT_LAST_KEY = "dailyReportLast";

export type ReportEnv = { DB: D1Database; REPORT_EMAIL?: { send(m: unknown): Promise<unknown> }; APP_URL?: string };

const TZ = "Europe/Istanbul";
const pad = (n: number) => String(n).padStart(2, "0");

/** İstanbul takvim günü: "YYYY-MM-DD" */
export function istDay(d: Date): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return p; // en-CA => 2026-12-04
}
const trDay = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
function trDateTime(d: Date): string {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

// Yalnızca SELECT. Pencere: son 24 saat (UTC; tarih kolonları ISO metin).
export const REPORT_SQL = `SELECT
 (SELECT COUNT(*) FROM "User" WHERE "email" != 'sample-anonymous@ornek.ifsasikayetvar.invalid' AND datetime("createdAt") >= datetime('now','-1 day')) AS uye24,
 (SELECT COUNT(*) FROM "User" WHERE "email" != 'sample-anonymous@ornek.ifsasikayetvar.invalid') AS uyeT,
 (SELECT COUNT(*) FROM "User" WHERE "companyId" IS NOT NULL) AS firmaTemsilciT,
 (SELECT COUNT(*) FROM "Complaint" WHERE "isSample" = 0 AND datetime("createdAt") >= datetime('now','-1 day')) AS sikayet24,
 (SELECT COUNT(*) FROM "Complaint" WHERE "isSample" = 0) AS sikayetT,
 (SELECT COUNT(*) FROM "Complaint" WHERE "status"='PENDING') AS bekleyen,
 (SELECT COUNT(*) FROM "Complaint" WHERE "status"='APPROVED' AND "isSample"=0) AS yayinda,
 (SELECT COUNT(*) FROM "Complaint" WHERE "isSample"=0 AND "resolved"=1 AND datetime("resolvedAt") >= datetime('now','-1 day')) AS cozulen24,
 (SELECT COUNT(*) FROM "Complaint" WHERE "isSample"=0 AND "resolved"=1) AS cozulenT,
 (SELECT COUNT(*) FROM "Reply" WHERE "isCompany"=1 AND datetime("createdAt") >= datetime('now','-1 day')) AS cevap24,
 (SELECT COUNT(*) FROM "Reply" WHERE "isCompany"=1) AS cevapT,
 (SELECT COUNT(*) FROM "Comment" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS yorum24,
 (SELECT COUNT(*) FROM "Comment") AS yorumT,
 (SELECT COUNT(*) FROM "MeToo" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS banadaoldu24,
 (SELECT COUNT(*) FROM "MeToo") AS banadaolduT,
 (SELECT COUNT(*) FROM "Company" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS firma24,
 (SELECT COUNT(*) FROM "Company") AS firmaT,
 (SELECT COUNT(*) FROM "BlueTickRequest" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS mavitik24,
 (SELECT COUNT(*) FROM "BlueTickRequest" WHERE "status"='PENDING') AS mavitikBekleyen,
 (SELECT COUNT(*) FROM "FirmPremiumRequest" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS premium24,
 (SELECT COUNT(*) FROM "FirmPremiumRequest" WHERE "status"='PENDING') AS premiumBekleyen,
 (SELECT COUNT(*) FROM "ClaimRequest" WHERE "status"='PENDING') AS sahiplenmeBekleyen,
 (SELECT COUNT(*) FROM "ScamReport" WHERE datetime("createdAt") >= datetime('now','-1 day')) AS dikkat24,
 (SELECT COUNT(*) FROM "Report" WHERE "status"='OPEN') AS acikRapor,
 (SELECT COUNT(*) FROM "RemovalRequest" WHERE "status"='PENDING') AS kaldirma,
 (SELECT COUNT(*) FROM "ContactMessage" WHERE "status"='NEW') AS iletisim,
 (SELECT COUNT(*) FROM "SupportTicket" WHERE "status"='NEW') AS destek`;

export type ReportData = {
  now: Date;
  today: string;
  yesterday: string;
  counts: Record<string, number>;
  visitorsToday: { pageViews: number; visitors: number } | null;
  visitorsYesterday: { pageViews: number; visitors: number } | null;
  visitorsTotal: { pageViews: number; visitors: number };
  trackingSince: string | null;
};

export async function collectReport(env: ReportEnv, now = new Date()): Promise<ReportData> {
  const row = (await env.DB.prepare(REPORT_SQL).first<Record<string, number>>()) ?? {};
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(row)) counts[k] = Number(v) || 0;
  const today = istDay(now);
  const yesterday = istDay(new Date(now.getTime() - 86400000));
  let visitorsToday: ReportData["visitorsToday"] = null;
  let visitorsYesterday: ReportData["visitorsYesterday"] = null;
  let visitorsTotal = { pageViews: 0, visitors: 0 };
  let trackingSince: string | null = null;
  try {
    const rs = await env.DB.prepare('SELECT "date", "pageViews", "visitors" FROM "DailyStats" ORDER BY "date" ASC').all<{ date: string; pageViews: number; visitors: number }>();
    for (const r of rs.results ?? []) {
      if (!trackingSince) trackingSince = r.date;
      visitorsTotal = { pageViews: visitorsTotal.pageViews + Number(r.pageViews), visitors: visitorsTotal.visitors + Number(r.visitors) };
      if (r.date === today) visitorsToday = { pageViews: Number(r.pageViews), visitors: Number(r.visitors) };
      if (r.date === yesterday) visitorsYesterday = { pageViews: Number(r.pageViews), visitors: Number(r.visitors) };
    }
  } catch {
    /* tablo yoksa ziyaretçi bölümü "veri yok" gösterir */
  }
  return { now, today, yesterday, counts, visitorsToday, visitorsYesterday, visitorsTotal, trackingSince };
}

export function reportSubject(d: ReportData) {
  return `İfşa Şikayetvar Günlük Rapor – ${trDay(d.today)}`;
}

type Line = [label: string, last24: number | string, total?: number | string];
function sections(d: ReportData): { title: string; lines: Line[] }[] {
  const c = d.counts;
  const vis = (v: ReportData["visitorsToday"]) => (v ? `${v.visitors} ziyaretçi / ${v.pageViews} sayfa görüntüleme` : "0 ziyaretçi / 0 sayfa görüntüleme (kayıt yok)");
  return [
    { title: "Ziyaretçi (İstanbul günü)", lines: [
      [`Dün (${trDay(d.yesterday)})`, vis(d.visitorsYesterday)],
      [`Bugün (${trDay(d.today)}, şu ana kadar)`, vis(d.visitorsToday)],
      ["Sayım başlangıcından beri toplam", `${d.visitorsTotal.visitors} ziyaretçi-günü / ${d.visitorsTotal.pageViews} sayfa görüntüleme`],
    ] },
    { title: "Üyeler", lines: [["Yeni üye", c.uye24, c.uyeT], ["Firma temsilcisi üye", "–", c.firmaTemsilciT]] },
    { title: "Şikayetler", lines: [
      ["Yeni şikayet", c.sikayet24, c.sikayetT],
      ["Onay bekleyen", "–", c.bekleyen],
      ["Yayında", "–", c.yayinda],
      ["Çözülen", c.cozulen24, c.cozulenT],
      ["Firma cevabı", c.cevap24, c.cevapT],
      ["Yorum", c.yorum24, c.yorumT],
      ["“Bana da oldu” tıklaması", c.banadaoldu24, c.banadaolduT],
    ] },
    { title: "Firmalar", lines: [["Yeni firma", c.firma24, c.firmaT], ["Sahiplenme başvurusu (bekleyen)", "–", c.sahiplenmeBekleyen]] },
    { title: "Başvurular ve bekleyenler", lines: [
      ["Mavi tik başvurusu", c.mavitik24, `bekleyen: ${c.mavitikBekleyen}`],
      ["Firma paketi başvurusu", c.premium24, `bekleyen: ${c.premiumBekleyen}`],
      ["Dikkat listesi bildirimi", c.dikkat24],
      ["Açık şikayet bildirimi (rapor)", "–", c.acikRapor],
      ["Kaldırma talebi (bekleyen)", "–", c.kaldirma],
      ["Yeni iletişim mesajı", "–", c.iletisim],
      ["Yeni destek talebi", "–", c.destek],
    ] },
  ];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function reportNote(d: ReportData) {
  return d.trackingSince
    ? `Ziyaretçi sayımı ${trDay(d.trackingSince)} tarihinde başladı; önceki günlerin ziyaretçi verisi yoktur. Ziyaretçi = günlük tekil (IP+tarayıcı özeti, ham IP saklanmaz); botlar, yönetim ve dosya istekleri sayılmaz.`
    : "Ziyaretçi sayımı yeni başladı; henüz kayıt yok.";
}

export function reportText(d: ReportData, appUrl = "https://ifsasikayetvar.com") {
  const out: string[] = [`İfşa Şikayetvar Günlük Rapor – ${trDay(d.today)}`, `Hazırlanma: ${trDateTime(d.now)} (İstanbul saati). Sayılar “son 24 saat” ve “toplam” olarak verilir.`, ""];
  for (const s of sections(d)) {
    out.push(s.title.toLocaleUpperCase("tr-TR"));
    for (const [l, a, t] of s.lines) {
      if (t === undefined) out.push(`- ${l}: ${a}`);
      else if (a === "–") out.push(`- ${l}: ${t}`);
      else out.push(`- ${l}: ${a} (son 24 saat) | ${typeof t === "number" ? `toplam: ${t}` : t}`);
    }
    out.push("");
  }
  out.push(reportNote(d), "", `Yönetim: ${appUrl}/admin?sekme=rapor`);
  return out.join("\n");
}

export function reportHtml(d: ReportData, appUrl = "https://ifsasikayetvar.com") {
  const blocks = sections(d)
    .map((s) => {
      const rows = s.lines
        .map(([l, a, t]) => {
          const cells = t === undefined ? `<td style="padding:6px 10px;text-align:right;font-weight:700" colspan="2">${esc(String(a))}</td>` : `<td style="padding:6px 10px;text-align:right;font-weight:700">${esc(String(a))}</td><td style="padding:6px 10px;text-align:right;color:#475569">${esc(String(t))}</td>`;
          return `<tr style="border-top:1px solid #e2e8f0"><td style="padding:6px 10px">${esc(l)}</td>${cells}</tr>`;
        })
        .join("");
      const head = s.title.startsWith("Ziyaretçi") ? "" : `<tr style="background:#f1f5f9;color:#475569;font-size:12px"><td style="padding:4px 10px"></td><td style="padding:4px 10px;text-align:right">Son 24 saat</td><td style="padding:4px 10px;text-align:right">Toplam</td></tr>`;
      return `<h3 style="margin:22px 0 6px;font-size:15px;color:#0f172a">${esc(s.title)}</h3><table style="width:100%;border-collapse:collapse;font-size:14px">${head}${rows}</table>`;
    })
    .join("");
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a"><div style="max-width:620px;margin:0 auto;padding:20px"><div style="background:#0f172a;color:#fff;border-radius:12px 12px 0 0;padding:18px 20px"><div style="font-size:12px;opacity:.7">İfşa Şikayetvar</div><div style="font-size:20px;font-weight:800">Günlük Rapor – ${trDay(d.today)}</div><div style="font-size:12px;opacity:.7;margin-top:4px">Hazırlanma: ${esc(trDateTime(d.now))} (İstanbul saati)</div></div><div style="background:#fff;border-radius:0 0 12px 12px;padding:6px 20px 20px;border:1px solid #e2e8f0;border-top:0">${blocks}<p style="margin:20px 0 0;font-size:12px;color:#64748b">${esc(reportNote(d))}</p><p style="margin:12px 0 0;font-size:13px"><a href="${appUrl}/admin?sekme=rapor" style="color:#2563eb">Yönetim paneli</a></p></div></div></body></html>`;
}

// --- MIME (Email Routing send_email: ham ileti) ---
const enc = new TextEncoder();
function b64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const b64Text = (t: string) => (b64(enc.encode(t)).match(/.{1,76}/g) ?? []).join("\r\n");
const encWord = (t: string) => `=?UTF-8?B?${b64(enc.encode(t))}?=`;

export function buildMime(subject: string, text: string, html: string, messageId: string, date: Date) {
  const boundary = "=_ifsa_" + messageId.replace(/[^a-z0-9]/gi, "").slice(0, 16);
  return [
    `From: ${encWord(REPORT_FROM_NAME)} <${REPORT_FROM}>`,
    `To: ${REPORT_TO}`,
    `Subject: ${encWord(subject)}`,
    `Date: ${date.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${messageId}@ifsasikayetvar.com>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64Text(text),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64Text(html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

export type SendResult = { ok: boolean; subject: string; error?: string; at: string };

/** Raporu hazırlar ve YALNIZCA REPORT_TO adresine gönderir. Hata fırlatmaz; sonucu döndürür ve Setting'e yazar. */
export async function sendDailyReport(env: ReportEnv, trigger: "cron" | "admin"): Promise<SendResult> {
  const now = new Date();
  let subject = "İfşa Şikayetvar Günlük Rapor";
  let result: SendResult;
  try {
    if (!env.REPORT_EMAIL) throw new Error("REPORT_EMAIL send_email bağlaması yok");
    const d = await collectReport(env, now);
    subject = reportSubject(d);
    const appUrl = env.APP_URL || "https://ifsasikayetvar.com";
    const id = `rapor-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const raw = buildMime(subject, reportText(d, appUrl), reportHtml(d, appUrl), id, now);
    // "cloudflare:email" çalışma zamanı modülüdür; webpack/OpenNext paketlemesi çözmesin diye dinamik ve paketleyiciden gizli.
    const { EmailMessage } = await import(/* webpackIgnore: true */ "cloudflare:email");
    await env.REPORT_EMAIL.send(new EmailMessage(REPORT_FROM, REPORT_TO, raw));
    result = { ok: true, subject, at: now.toISOString() };
  } catch (e) {
    result = { ok: false, subject, error: String((e as Error)?.message || e).slice(0, 300), at: now.toISOString() };
  }
  try {
    await env.DB.prepare('INSERT INTO "Setting" ("key","value","updatedAt") VALUES (?1,?2,?3) ON CONFLICT("key") DO UPDATE SET "value"=?2, "updatedAt"=?3')
      .bind(REPORT_LAST_KEY, JSON.stringify({ ...result, trigger }), now.toISOString())
      .run();
    // Tekilleştirme tablosunda 3 günden eski kayıtları temizle (yalnızca ziyaretçi özetleri).
    await env.DB.prepare('DELETE FROM "DailyVisitor" WHERE "day" < ?1').bind(istDay(new Date(now.getTime() - 3 * 86400000))).run();
  } catch {
    /* kayıt başarısız olsa da sonucu döndür */
  }
  console.log(`[daily-report] trigger=${trigger} ok=${result.ok}${result.error ? " error=" + result.error : ""}`);
  return result;
}

/** Cron: günlük 06:00 UTC = 09:00 İstanbul. */
export const REPORT_CRON = "0 6 * * *";
