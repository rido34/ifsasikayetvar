import { NextResponse, type NextRequest } from "next/server";

// Güvenlik başlıkları (dinamik yanıtlar). Statik dosyalar (ASSETS) middleware'den geçmez; onlar için public/_headers.
// CSP: Next.js satır içi hydration betikleri kullandığından script-src 'unsafe-inline' gerekir (nonce kullanılmıyor).
// İzinli dış kaynaklar: Cloudflare Turnstile (giriş/kayıt formları) ve Cloudflare Web Analytics (çerezsiz). Görsel/video
// (R2) aynı kaynaktan /api/uploads/... ile sunulur, bu yüzden 'self' yeterlidir.
// Yalnızca `next dev` (webpack eval kaynak haritaları) 'unsafe-eval' ister; üretim derlemesinde eklenmez.
const DEV_EVAL = process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV_EVAL} https://challenges.cloudflare.com https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com https://img.youtube.com",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com https://challenges.cloudflare.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

function secure(res: NextResponse, host: string, path = "") {
  const h = res.headers;
  // /api/* yanıtları (dosya sunumu dâhil) kendi CSP'sini taşır (ör. yüklemeler için "default-src 'none'; sandbox"); üzerine yazılmaz.
  if (!path.startsWith("/api/")) h.set("Content-Security-Policy", CSP);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  // HSTS yalnızca kendi alan adlarımızda (workers.dev kendi HSTS'sini yönetir).
  if (host === "ifsasikayetvar.com" || host === "www.ifsasikayetvar.com") h.set("Strict-Transport-Security", "max-age=15552000");
  // workers.dev adresi arama motorlarına kapalı (asıl adres apex alan adı; canonical da oraya bakar).
  if (host.endsWith(".workers.dev")) h.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

// www.ifsasikayetvar.com → ifsasikayetvar.com (kalıcı yönlendirme; yol ve sorgu korunur).
const PUBLIC_CACHE_PATHS = new Set(["/", "/firmalar", "/dilekce", "/sikayetler"]);
const PUBLIC_CACHE_POLICY = "public, s-maxage=60, stale-while-revalidate=300";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase();
  const path = req.nextUrl.pathname;

  // Film İzle artık herkese açık değil; eski katalog, detay ve oynatıcı adreslerini kalıcı olarak TV ana sayfasına taşı.
  if (path === "/tv/film-izle" || path.startsWith("/tv/film-izle/")) {
    return secure(NextResponse.redirect(new URL("/tv", "https://ifsasikayetvar.com"), 301), host, path);
  }

  if (host === "www.ifsasikayetvar.com") {
    const url = new URL(req.nextUrl.pathname + req.nextUrl.search, "https://ifsasikayetvar.com");
    return secure(NextResponse.redirect(url, 301), host, path);
  }

  const response = NextResponse.next();
  // Oturum çerezi bulunmayan ziyaretçilere ortak, herkese açık HTML yanıtlarını kısa süreli CDN önbelleğine aç.
  // Kullanıcı oturumu olan istekler hiçbir zaman ortak önbelleğe alınmaz.
  if (!req.headers.get("cookie") && !req.nextUrl.search && PUBLIC_CACHE_PATHS.has(path)) {
    response.headers.set("Cache-Control", PUBLIC_CACHE_POLICY);
    response.headers.set("Cloudflare-CDN-Cache-Control", PUBLIC_CACHE_POLICY);
  }
  return secure(response, host, path);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
