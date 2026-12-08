// Hafif OG (paylaşım) görseli üretici: gömülü bitmap yazı tipi + paletli PNG (CompressionStream ile deflate).
// next/og (wasm) kullanılmaz: Worker paket sınırı ve CPU süresi için. Saf TS, dış bağımlılık yok.
import { OG_FONT_B64 } from "./font-data";

export type RGB = [number, number, number];
type Glyph = { adv: number; x: number; y: number; w: number; h: number; data: Uint8Array };
type Face = { size: number; ascent: number; descent: number; glyphs: Map<number, Glyph> };

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

let facesP: Promise<Face[]> | null = null;
export function loadFaces(): Promise<Face[]> {
  facesP ??= (async () => {
    const raw = await inflate(Uint8Array.from(atob(OG_FONT_B64), (c) => c.charCodeAt(0)));
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    let o = 0;
    const n = raw[o++];
    const faces: Face[] = [];
    for (let i = 0; i < n; i++) {
      const size = raw[o], ascent = raw[o + 1], descent = raw[o + 2], count = dv.getUint16(o + 3, true);
      o += 5;
      const glyphs = new Map<number, Glyph>();
      for (let g = 0; g < count; g++) {
        const code = dv.getUint16(o, true), adv = dv.getUint16(o + 2, true) / 4, x = dv.getInt8(o + 4), y = dv.getInt8(o + 5), w = raw[o + 6], h = raw[o + 7];
        o += 8;
        const len = Math.ceil((w * h) / 2);
        glyphs.set(code, { adv, x, y, w, h, data: raw.subarray(o, o + len) });
        o += len;
      }
      faces.push({ size, ascent, descent, glyphs });
    }
    return faces;
  })();
  return facesP;
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b: Uint8Array) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length); const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** Paletli (en çok 256 renk) çizim yüzeyi. Metin kenar yumuşatma 16 kademe; renkler alttaki renkle karıştırılır. */
export class OgCanvas {
  readonly px: Uint8Array;
  private pal: RGB[] = [];
  private idx = new Map<number, number>();
  constructor(readonly w: number, readonly h: number, bg: RGB) { this.px = new Uint8Array(w * h); this.color(bg); }
  color(c: RGB): number {
    const k = (c[0] << 16) | (c[1] << 8) | c[2];
    let i = this.idx.get(k);
    if (i === undefined) {
      if (this.pal.length >= 256) { // palet doldu: en yakın renk
        let best = 0, bd = Infinity;
        this.pal.forEach((p, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; best = j; } });
        return best;
      }
      i = this.pal.length; this.pal.push(c); this.idx.set(k, i);
    }
    return i;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, r = 0) {
    const ci = this.color(c);
    for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) {
      if (r) { // köşe yuvarlama
        const dx = xx < x + r ? x + r - xx : xx >= x + w - r ? xx - (x + w - r - 1) : 0;
        const dy = yy < y + r ? y + r - yy : yy >= y + h - r ? yy - (y + h - r - 1) : 0;
        if (dx && dy && dx * dx + dy * dy > r * r) continue;
      }
      this.px[yy * this.w + xx] = ci;
    }
  }
  private memo = new Map<number, number>();
  private blend(x: number, y: number, c: RGB, a: number, ck: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !a) return;
    const i = y * this.w + x;
    const mk = ck * 4096 + this.px[i] * 16 + a; const m = this.memo.get(mk);
    if (m !== undefined) { this.px[i] = m; return; }
    const r = this.mix(this.px[i], c, a); this.memo.set(mk, r); this.px[i] = r;
  }
  private mix(bi: number, c: RGB, a: number): number {
    if (a >= 15) return this.color(c);
    const b = this.pal[bi];
    const t = a / 15;
    return this.color([Math.round(b[0] + (c[0] - b[0]) * t), Math.round(b[1] + (c[1] - b[1]) * t), Math.round(b[2] + (c[2] - b[2]) * t)]);
  }
  /** Taban çizgisi (baseline) y'de metin çizer; genişliği döndürür. */
  text(face: Face, s: string, x: number, baseline: number, c: RGB): number {
    let pen = x; const ck = this.color(c);
    for (const ch of s) {
      const g = face.glyphs.get(ch.codePointAt(0)!) ?? face.glyphs.get(63)!;
      const ox = Math.round(pen) + g.x, oy = baseline + g.y;
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
        const n = j * g.w + i; const v = n & 1 ? g.data[n >> 1] & 15 : g.data[n >> 1] >> 4;
        if (v) this.blend(ox + i, oy + j, c, v, ck);
      }
      pen += g.adv;
    }
    return pen - x;
  }
  async png(): Promise<Uint8Array> {
    const raw = new Uint8Array((this.w + 1) * this.h);
    for (let y = 0; y < this.h; y++) raw.set(this.px.subarray(y * this.w, (y + 1) * this.w), y * (this.w + 1) + 1);
    const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer);
    dv.setUint32(0, this.w); dv.setUint32(4, this.h); ihdr[8] = 8; ihdr[9] = 3;
    const plte = new Uint8Array(this.pal.length * 3); this.pal.forEach((p, i) => plte.set(p, i * 3));
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array())];
    const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
}

export function measure(face: Face, s: string) { let w = 0; for (const ch of s) w += (face.glyphs.get(ch.codePointAt(0)!) ?? face.glyphs.get(63)!).adv; return w; }
/** Kelime kaydırma; en çok maxLines satır, taşarsa "…" */
export function wrap(face: Face, s: string, maxW: number, maxLines: number): string[] {
  const words = s.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = []; let cur = "";
  for (let wi = 0; wi < words.length; wi++) {
    let word = words[wi];
    while (measure(face, word) > maxW && word.length > 1) { // çok uzun kelimeyi böl
      let k = word.length; while (k > 1 && measure(face, word.slice(0, k)) > maxW) k--;
      if (cur) { lines.push(cur); cur = ""; }
      lines.push(word.slice(0, k)); word = word.slice(k);
      if (lines.length >= maxLines) break;
    }
    const t = cur ? `${cur} ${word}` : word;
    if (measure(face, t) <= maxW) cur = t; else { lines.push(cur); cur = word; }
    if (lines.length >= maxLines) { cur = ""; break; }
  }
  if (cur) lines.push(cur);
  const truncated = lines.length > maxLines || words.join(" ").length > lines.join(" ").length;
  const outL = lines.slice(0, maxLines);
  if (truncated && outL.length) {
    let last = outL[outL.length - 1];
    while (last && measure(face, last + "…") > maxW) last = last.slice(0, -1).trimEnd();
    outL[outL.length - 1] = last + "…";
  }
  return outL;
}

export const OG_W = 1200, OG_H = 630;
const BRAND: RGB = [5, 150, 105], INK: RGB = [15, 23, 42], MUTED: RGB = [71, 85, 105], BG: RGB = [248, 250, 252], WHITE: RGB = [255, 255, 255];
export type Pill = { text: string; bg: RGB; fg: RGB };

/** Ortak kart düzeni: üst marka satırı + isteğe bağlı etiket, üst başlık (kicker), büyük başlık, alt bilgi satırları, alt şerit. */
export async function renderCard(o: { kicker?: string; title: string; lines?: string[]; rows?: string[]; pill?: Pill; footer?: string; accent?: RGB }): Promise<Uint8Array> {
  const [big, mid, small] = await loadFaces();
  const c = new OgCanvas(OG_W, OG_H, BG);
  const accent = o.accent ?? BRAND;
  c.rect(0, 0, OG_W, 14, accent);
  c.rect(60, 54, 56, 56, accent, 14);
  c.text(mid, "!", 60 + 28 - measure(mid, "!") / 2, 97, WHITE);
  c.text(mid, "İfşa Şikayetvar", 132, 96, accent);
  if (o.pill) {
    const tw = measure(small, o.pill.text); const pw = Math.round(tw + 48);
    c.rect(OG_W - 60 - pw, 56, pw, 52, o.pill.bg, 26);
    c.text(small, o.pill.text, OG_W - 60 - pw + 24, 92, o.pill.fg);
  }
  let y = 190;
  if (o.kicker) { for (const l of wrap(mid, o.kicker, OG_W - 120, 1)) c.text(mid, l, 60, y, MUTED); y += 78; }
  const tl = wrap(big, o.title, OG_W - 120, o.lines?.length ? 3 : 4);
  for (const l of tl) { c.text(big, l, 60, y, INK); y += 78; }
  y += 6;
  for (const r of (o.rows ?? []).slice(0, 3)) { const ws = wrap(mid, r, OG_W - 120, 1); if (ws[0]) { c.text(mid, ws[0], 60, y, INK); y += 56; } }
  for (const l of (o.lines ?? []).slice(0, 2)) { const ws = wrap(small, l, OG_W - 120, 1); if (ws[0] && y < OG_H - 110) { c.text(small, ws[0], 60, y, MUTED); y += 44; } }
  c.rect(0, OG_H - 84, OG_W, 84, accent);
  c.text(small, o.footer ?? "ifsasikayetvar.com · Yaşadığın sorunu paylaş, firmalar cevap versin.", 60, OG_H - 32, WHITE);
  return c.png();
}

/** Düzen değişince artırın: eski önbellek kullanılmaz */
export const OG_LAYOUT_VERSION = "v2";
/** PNG yanıtı + Cloudflare edge önbelleği (varsa). key değiştikçe görsel yenilenir. */
export async function cachedPng(cacheKey: string, make: () => Promise<Uint8Array>): Promise<Response> {
  const headers = { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cache: Cache | undefined = (globalThis as any).caches?.default;
  const req = new Request(`https://og-cache.local/${OG_LAYOUT_VERSION}/${encodeURIComponent(cacheKey)}`);
  if (cache) { const hit = await cache.match(req).catch(() => undefined); if (hit) return hit; }
  const res = new Response(await make() as BodyInit, { headers });
  if (cache) await cache.put(req, res.clone()).catch(() => {});
  return res;
}
