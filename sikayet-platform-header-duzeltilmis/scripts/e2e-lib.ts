// Yerel uçtan uca doğrulama betikleri için ortak yardımcılar (yalnızca yerel önizleme + yerel D1).
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
export const BASE = process.env.APP_URL || "http://localhost:3211";
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const q = (sql: string, ...a: (string | number | null)[]) => { const d = new DatabaseSync(d1File, { readOnly: true }); try { return d.prepare(sql).all(...a) as Record<string, any>[]; } finally { d.close(); } };
export const w = (sql: string, ...a: (string | number | null)[]) => { const d = new DatabaseSync(d1File); try { d.prepare(sql).run(...a); } finally { d.close(); } };
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
export const ADMIN = [/E-posta: (\S+)/.exec(creds)![1], /Şifre: (\S+)/.exec(creds)![1]];
let fails = 0;
export const chk = (n: string, ok: boolean, info?: string) => { if (!ok) fails++; console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };
export const done = () => { console.log(fails ? `\n${fails} kontrol BAŞARISIZ` : "\nTüm kontroller başarılı"); process.exit(fails ? 1 : 0); };
export const iso = (ms: number) => new Date(ms).toISOString();
export const DAY = 86400000;
export async function browser(): Promise<Browser> { return chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] }); }
export async function mk(b: Browser): Promise<BrowserContext> { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c; }
export async function post(p: Page, click: () => Promise<unknown>) {
  await Promise.all([p.waitForResponse((r) => r.request().method() === "POST", { timeout: 20000 }), click()]);
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(400);
}
export async function go(p: Page, path: string) { const r = await p.goto(`${BASE}${path}`); await p.waitForLoadState("networkidle"); return r; }
export async function signup(p: Page, name: string, email: string) {
  await go(p, "/kayit");
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
  return String(q("SELECT id FROM User WHERE email = ?", email)[0].id);
}
export async function login(p: Page, email: string, pw: string) {
  await go(p, "/giris"); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', pw); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => u.pathname !== "/giris");
}
export function outDir(name: string) { const d = `screenshots-preview/${name}`; fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return d; }
/** Yerel test şikayeti (SQL) */
export function mkComplaint(id: string, title: string, uid: string, opts: { status?: string; ageH?: number; anon?: number | null; companyId?: string; categoryId?: string; resolved?: number; rating?: number | null } = {}) {
  const co = opts.companyId ?? String(q('SELECT id FROM "Company" ORDER BY name LIMIT 1')[0].id);
  const ca = opts.categoryId ?? String(q('SELECT id FROM "Category" LIMIT 1')[0].id);
  const st = opts.status ?? "APPROVED"; const t = Date.now() - (opts.ageH ?? 1) * 3600000;
  w('INSERT INTO "Complaint" (id,title,body,searchText,status,ip,userId,companyId,categoryId,createdAt,updatedAt,approvedAt,anonymous,resolved,rating) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    id, title, "Bu bir yerel test şikayetidir; ödeme yaptım ama ürün gelmedi ve kimse dönüş yapmadı, mağduriyetim sürüyor.", title.toLowerCase(), st, "127.0.0.1", uid, co, ca, iso(t), iso(t), st === "APPROVED" ? iso(t) : null, opts.anon ?? null, opts.resolved ?? 0, opts.rating ?? null);
}
