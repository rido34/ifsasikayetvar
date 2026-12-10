// Video doğrulama: dosya imzasına (magic bytes) bakar, tarayıcının bildirdiği content-type'a güvenmez.
// Dönüştürme (transcode) yapılmaz; dosya olduğu gibi saklanır.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
// Retained for the general attachment API; IFSA TV uses a separate large-file upload flow.
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_PHOTOS = 5;
export const MAX_PHOTOS_VERIFIED = 10; // Doğrulanmış üye (mavi tik): şikayet başına fotoğraf sınırı
export const photoLimit = (verified: boolean) => (verified ? MAX_PHOTOS_VERIFIED : MAX_PHOTOS);
export const COVER_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;
export const MAX_COVER_BYTES = 3 * 1024 * 1024;
export const MAX_VIDEOS = 1;

export type VideoKind = { type: "video/mp4" | "video/quicktime" | "video/webm"; ext: ".mp4" | ".mov" | ".webm" };

const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

// ISO-BMFF "ftyp" markaları: bunlar video değil, görüntü (HEIC/AVIF) kapsayıcılarıdır; reddedilir.
const IMAGE_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs", "mif1", "msf1", "avif", "avis"]);

/** İlk baytlara bakarak MP4 / MOV (QuickTime) / WebM olup olmadığını söyler; değilse null. */
export function sniffVideo(head: Uint8Array): VideoKind | null {
  if (head.length >= 16 && ascii(head, 4, 4) === "ftyp") {
    const size = ((head[0] << 24) | (head[1] << 16) | (head[2] << 8) | head[3]) >>> 0;
    if (size < 16 || size > 4096) return null;
    const brand = ascii(head, 8, 4);
    if (IMAGE_BRANDS.has(brand.toLowerCase())) return null;
    if (brand === "qt  ") return { type: "video/quicktime", ext: ".mov" };
    return { type: "video/mp4", ext: ".mp4" };
  }
  if (head.length >= 32 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    // EBML başlığı; DocType "webm" ilk 64 bayt içinde olmalı ("matroska" kabul edilmez)
    const s = ascii(head, 0, Math.min(head.length, 64));
    if (s.includes("webm")) return { type: "video/webm", ext: ".webm" };
  }
  return null;
}

export function randomName(ext: string) {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("") + ext;
}

export const UPLOAD_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp|mp4|mov|webm)$/;

export const AVATAR_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const LOGO_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;
export const CLAIM_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const MAX_CLAIM_DOC_BYTES = 5 * 1024 * 1024;
export const MAX_CLAIM_DOCS = 3;

/** İstek gövdesini en çok `max` bayt olacak şekilde okur; aşılırsa null. */
export async function readBodyLimited(req: Request, max: number): Promise<Uint8Array | null> {
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) { await reader.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export const isPdf = (b: Uint8Array) => b.length > 8 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d; // "%PDF-"
