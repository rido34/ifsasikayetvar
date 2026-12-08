// Canlı site: yönetici girişi → /admin?sekme=rapor → "Raporu şimdi gönder" (TEK test e-postası, yalnızca ifsadolandiricisayfalar@gmail.com).
// Şifre ADMIN_CREDENTIALS.txt'den okunur, yazdırılmaz. Kullanım: APP_URL=https://ifsasikayetvar.com npx tsx scripts/verify-rapor.ts [--send]
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.APP_URL || "https://ifsasikayetvar.com";
const creds = fs.readFileSync("ADMIN_CREDENTIALS.txt", "utf8");
const email = /E-posta: (\S+)/.exec(creds)![1];
const pw = /Şifre: (\S+)/.exec(creds)![1];
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, locale: "tr-TR" });
  await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p = await c.newPage();
  await p.goto(`${BASE}/giris`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', pw); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => u.pathname !== "/giris", { timeout: 30000 });
  await p.goto(`${BASE}/admin?sekme=rapor`); await p.waitForLoadState("networkidle");
  console.log("admin rapor sekmesi:", (await p.locator('[data-testid="rapor-admin"]').count()) ? "var" : "YOK");
  await p.screenshot({ path: "screenshots-preview/rapor/once.png", fullPage: true });
  if (process.argv.includes("--send")) {
    await Promise.all([p.waitForURL(/sekme=rapor/, { timeout: 60000 }), p.click('[data-testid="rapor-gonder"]')]);
    await p.waitForLoadState("networkidle");
    console.log("sonuç:", (await p.locator('[data-testid="rapor-admin"]').innerText()).split("\n").filter((l) => /Rapor gönder|Son gönderim|hata/i.test(l)).join(" | "));
    await p.screenshot({ path: "screenshots-preview/rapor/sonra.png", fullPage: true });
  }
  await b.close();
})();
