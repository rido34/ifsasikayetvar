import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3212";
const OUT = process.env.OUT || "screenshots-preview/hero2";
const tag = process.env.TAG || "yerel";
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 });
  await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p = await c.newPage();
  const errs: string[] = [];
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(BASE + "/"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/01-${tag}-ana-sayfa-ust-mobil.png` });
  const hero = p.locator("section").first();
  await hero.screenshot({ path: `${OUT}/02-${tag}-hero-tam-kare1-mobil.png` });
  const snap = () => p.evaluate(() => ({
    word: document.querySelector("h1 [aria-hidden]")?.textContent,
    ph: (document.querySelector('main input[name="q"], input[name="q"]') as HTMLInputElement | null)?.placeholder,
    step: [...document.querySelectorAll('[data-testid="hero-steps"] li')].map((e) => getComputedStyle(e).backgroundColor).join(" | "),
    wave: getComputedStyle(document.querySelector(".hero-wave") ?? document.body).transform,
  }));
  const s1 = await snap();
  await p.waitForTimeout(4200);
  await hero.screenshot({ path: `${OUT}/03-${tag}-hero-tam-kare2-mobil.png` });
  const s2 = await snap();
  console.log("kare1", JSON.stringify(s1)); console.log("kare2", JSON.stringify(s2));
  console.log("stage:", await p.locator('[data-testid="hero-stage"]').count(), "steps:", await p.locator('[data-testid="hero-steps"]').count(), "empty:", await p.locator('[data-testid="hero-empty"]').count(), "ticker:", await p.locator('[data-testid="hero-ticker"]').count());
  console.log("scrollWidth<=390:", await p.evaluate(() => document.documentElement.scrollWidth <= 390), "h1:", await p.locator("h1").innerText());
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", reducedMotion: "reduce" });
  await c2.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p2 = await c2.newPage(); await p2.goto(BASE + "/"); await p2.waitForLoadState("networkidle"); await p2.waitForTimeout(3500);
  console.log("reduced-motion:", JSON.stringify(await p2.evaluate(() => ({ anim: getComputedStyle(document.querySelector(".hero-neon") ?? document.body).animationName, word: document.querySelector("h1")?.textContent, ph: (document.querySelector('input[name="q"]') as HTMLInputElement).placeholder }))));
  console.log("errors:", errs.length ? errs.slice(0, 3) : "yok");
  await b.close();
})();
