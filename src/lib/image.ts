// Fotoğraf doğrulama + üst veri (EXIF/GPS/XMP/yorum) temizleme. Saf JavaScript: Workers'ta çalışır
// (sharp çalışmaz). Görüntü yeniden kodlanmaz, yalnızca üst veri blokları çıkarılır (kayıpsız, çok hızlı).
// JPEG'te yalnızca EXIF "Orientation" etiketi korunur; böylece telefon fotoğrafları yan dönmez, GPS/cihaz bilgisi silinir.

export type CleanImage = { bytes: Uint8Array; type: "image/jpeg" | "image/png" | "image/webp"; ext: ".jpg" | ".png" | ".webp" };

const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

export function sanitizeImage(input: Uint8Array): CleanImage | null {
  if (input.length > 12 && input[0] === 0xff && input[1] === 0xd8) {
    const bytes = cleanJpeg(input);
    return bytes && { bytes, type: "image/jpeg", ext: ".jpg" };
  }
  if (input.length > 12 && input[0] === 0x89 && ascii(input, 1, 3) === "PNG") {
    const bytes = cleanPng(input);
    return bytes && { bytes, type: "image/png", ext: ".png" };
  }
  if (input.length > 20 && ascii(input, 0, 4) === "RIFF" && ascii(input, 8, 4) === "WEBP") {
    const bytes = cleanWebp(input);
    return bytes && { bytes, type: "image/webp", ext: ".webp" };
  }
  return null;
}

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// --- JPEG ---
function exifOrientation(seg: Uint8Array): number {
  // seg = "Exif\0\0" + TIFF
  if (seg.length < 20 || ascii(seg, 0, 4) !== "Exif") return 1;
  const t = seg.subarray(6);
  const le = ascii(t, 0, 2) === "II";
  if (!le && ascii(t, 0, 2) !== "MM") return 1;
  const dv = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const u16 = (o: number) => dv.getUint16(o, le);
  const u32 = (o: number) => dv.getUint32(o, le);
  try {
    const ifd = u32(4);
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (u16(e) === 0x0112) {
        const v = u16(e + 8);
        return v >= 1 && v <= 8 ? v : 1;
      }
    }
  } catch {}
  return 1;
}

function orientationSegment(o: number): Uint8Array {
  // FFE1 len "Exif\0\0" "MM\0*" 00000008 | 0001 | 0112 0003 00000001 oo00 0000 | 00000000
  const tiff = [0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const len = body.length + 2;
  return Uint8Array.from([0xff, 0xe1, len >> 8, len & 0xff, ...body]);
}

function cleanJpeg(b: Uint8Array): Uint8Array | null {
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let orient = 1;
  let i = 2;
  let sawScan = false;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd9) { parts.push(b.subarray(i)); sawScan = true; break; }
    if (m === 0xda) { parts.push(b.subarray(i)); sawScan = true; break; } // taramadan sonrası olduğu gibi
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { parts.push(b.subarray(i, i + 2)); i += 2; continue; }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return null;
    const seg = b.subarray(i, i + 2 + len);
    if (m === 0xe1) orient = Math.max(orient, exifOrientation(b.subarray(i + 4, i + 2 + len)));
    // Korunanlar: APP0 (JFIF), APP2 (ICC renk profili), APP14 (Adobe) ve tüm yapısal işaretler (SOF, DQT, DHT, DRI...).
    const dropped = m === 0xe1 || (m >= 0xe3 && m <= 0xed) || m === 0xef || m === 0xfe;
    if (!dropped) parts.push(seg);
    i += 2 + len;
  }
  if (!sawScan) return null;
  if (orient > 1) parts.splice(1, 0, orientationSegment(orient));
  return concat(parts);
}

// --- PNG ---
const PNG_KEEP = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "bKGD", "pHYs", "acTL", "fcTL", "fdAT"]);

function cleanPng(b: Uint8Array): Uint8Array | null {
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = 8;
  let end = false;
  while (i + 12 <= b.length) {
    const len = dv.getUint32(i);
    const type = ascii(b, i + 4, 4);
    if (i + 12 + len > b.length) return null;
    if (PNG_KEEP.has(type)) parts.push(b.subarray(i, i + 12 + len));
    i += 12 + len;
    if (type === "IEND") { end = true; break; }
  }
  return end ? concat(parts) : null;
}

// --- WebP ---
function cleanWebp(b: Uint8Array): Uint8Array | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const riffSize = dv.getUint32(4, true);
  const limit = Math.min(b.length, riffSize + 8);
  const chunks: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= limit) {
    const tag = ascii(b, i, 4);
    const len = dv.getUint32(i + 4, true);
    const total = 8 + len + (len & 1);
    if (i + 8 + len > limit) return null;
    if (tag !== "EXIF" && tag !== "XMP ") {
      const c = b.slice(i, Math.min(i + total, limit));
      if (tag === "VP8X") c[8] &= ~(0x08 | 0x04); // EXIF ve XMP bayraklarını kaldır
      chunks.push(c);
    }
    i += total;
  }
  if (!chunks.length) return null;
  const body = concat(chunks);
  const head = new Uint8Array(12);
  head.set(b.subarray(0, 12));
  new DataView(head.buffer).setUint32(4, body.length + 4, true);
  return concat([head, body]);
}
