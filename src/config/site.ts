// Görünen site adı (İfşa Şikayetvar). Worker, D1, kova, çerez ve yol adlarını değiştirmez.
import { env } from "@/lib/env";

export const SITE_NAME = "İfşa Şikayetvar";
export const SITE_TAGLINE = "Yaşadığın sorunu paylaş, firmalar cevap versin.";
export const SUPPORT_EMAIL = "destek@ifsasikayetvar.com";
export const CONTACT_PUBLIC_EMAIL = "iletisim@ifsasikayetvar.com";

// Ortam değişkenleri Workers'ta modül yüklenirken değil istek anında dolduğundan fonksiyon olarak okunur.
// Site iletişim adresi (yasal sayfalar, içerik kaldırma). Varsayılan: genel iletişim kutusu.
export const contactEmail = () => env("CONTACT_EMAIL") || CONTACT_PUBLIC_EMAIL;
// E-posta gönderimi için varsayılan gönderen adres
export const mailFrom = () => env("MAIL_FROM") || `${SITE_NAME} Destek <destek@ifsasikayetvar.com>`;
// Yeni şikayet / başvuru / kaldırma talebi bildirimlerinin gideceği yönetici adresi
export const adminNotifyEmail = () => env("ADMIN_NOTIFY_EMAIL") || "ifsadolandiricisayfalar@gmail.com";
export const appUrl = () => env("APP_URL") || "http://localhost:3210";

export const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/ifsasikayetvar" },
  { name: "TikTok", href: "https://www.tiktok.com/@ifsasikayetvar" },
  { name: "Facebook Sayfası", href: "https://www.facebook.com/share/1E4JpLkquv/" },
  { name: "Facebook Grubu", href: "https://www.facebook.com/share/g/1MDJQCnGDe/" },
  { name: "YouTube", href: "https://youtube.com/@ifsasikayetvar" },
] as const;

export const REPORT_REASONS = [
  "Kişisel veri içeriyor",
  "Hakaret / küfür içeriyor",
  "Gerçeğe aykırı / iftira",
  "Spam / reklam",
  "Yanlış firma",
  "Diğer",
];

export const REMOVAL_REASONS = [
  "Kişilik haklarının ihlali",
  "Kişisel verilerin paylaşılması (KVKK)",
  "Gerçeğe aykırı beyan",
  "Ticari sır / fikri mülkiyet ihlali",
  "Diğer",
];

// Yorum uzunluğu "sınırsız" kabul edilir; yalnızca kötüye kullanıma karşı yüksek teknik üst sınır vardır.
export const COMMENT_MAX = 20000;

// IndexNow (Bing, Yandex vb. arama motorlarına "yeni sayfa" bildirimi). Anahtar herkese açıktır: public/<anahtar>.txt dosyası aynı değeri içerir.
export const INDEXNOW_KEY = "90323ac9138549d48728abeb4bab99d4";

// Arama motoru site doğrulama kodları (Search Console / Bing Webmaster). Değer gelince Worker değişkeni olarak eklenir; yoksa meta etiketi yazılmaz.
export const googleSiteVerification = () => env("GOOGLE_SITE_VERIFICATION");
export const bingSiteVerification = () => env("BING_SITE_VERIFICATION");

/** Canonical + hreflang (tek dilli site: tr-TR ve x-default aynı adres). Alt sayfalar `alternates`ı üst düzeyden devralmadığı için her yerde bununla yazılır. */
export const pageAlternates = (path: string) => ({ canonical: path, languages: { "tr-TR": path, "x-default": path } });
