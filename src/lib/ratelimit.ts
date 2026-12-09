import { db } from "./db";

// Basit sabit pencereli hız sınırlama (D1 tablosu: RateLimit). V1 için yeterli; kesin atomik değildir.
// Daha sıkı koruma için Cloudflare WAF "Rate limiting rules" (kontrol panelinden) eklenebilir.
export const LIMITS = {
  signup: { limit: 5, windowSec: 3600, label: "Çok fazla üyelik denemesi" },
  login: { limit: 10, windowSec: 900, label: "Çok fazla giriş denemesi" },
  complaint: { limit: 5, windowSec: 3600, label: "Saatlik şikayet sınırına ulaştınız" },
  report: { limit: 20, windowSec: 3600, label: "Çok fazla bildirim gönderdiniz" },
  removal: { limit: 5, windowSec: 3600, label: "Çok fazla talep gönderdiniz" },
  upload: { limit: 40, windowSec: 3600, label: "Saatlik dosya yükleme sınırına ulaştınız" },
  avatar: { limit: 20, windowSec: 3600, label: "Saatlik profil fotoğrafı yükleme sınırına ulaştınız" },
  logo: { limit: 20, windowSec: 3600, label: "Saatlik logo yükleme sınırına ulaştınız" },
  claimDoc: { limit: 15, windowSec: 3600, label: "Saatlik belge yükleme sınırına ulaştınız" },
  resetIp: { limit: 5, windowSec: 3600, label: "Çok fazla şifre sıfırlama isteği gönderdiniz" },
  resetEmail: { limit: 3, windowSec: 3600, label: "Çok fazla şifre sıfırlama isteği" },
  resetTry: { limit: 20, windowSec: 900, label: "Çok fazla deneme yaptınız" },
  verifyResend: { limit: 3, windowSec: 3600, label: "Çok fazla doğrulama e-postası istediniz" },
  contact: { limit: 5, windowSec: 3600, label: "Çok fazla mesaj gönderdiniz" },
  comment: { limit: 10, windowSec: 3600, label: "Saatlik yorum sınırına ulaştınız" },
  commentIp: { limit: 30, windowSec: 3600, label: "Bu bağlantıdan çok fazla yorum gönderildi" },
  vote: { limit: 120, windowSec: 3600, label: "Saatlik oy sınırına ulaştınız" },
  metoo: { limit: 80, windowSec: 3600, label: "Saatlik “Bana da oldu” sınırına ulaştınız" },
  blueTick: { limit: 5, windowSec: 3600, label: "Çok fazla mavi tik başvurusu gönderdiniz" },
  support: { limit: 5, windowSec: 86400, label: "Günlük destek mesajı sınırına ulaştınız" },
  firmPremium: { limit: 5, windowSec: 3600, label: "Çok fazla premium başvurusu gönderdiniz" },
  walletTopUp: { limit: 5, windowSec: 3600, label: "Çok fazla cüzdan yükleme talebi gönderdiniz" },
  replyTemplate: { limit: 60, windowSec: 3600, label: "Çok fazla şablon işlemi yaptınız" },
  cover: { limit: 10, windowSec: 3600, label: "Saatlik kapak fotoğrafı yükleme sınırına ulaştınız" },
  profileExtras: { limit: 30, windowSec: 3600, label: "Çok fazla profil değişikliği yaptınız" },
  featureAct: { limit: 20, windowSec: 3600, label: "Çok fazla deneme yaptınız" },
  scamReport: { limit: 10, windowSec: 86400, label: "Günlük Dikkat bildirimi sınırına ulaştınız" },
  scamObjection: { limit: 5, windowSec: 3600, label: "Çok fazla itiraz gönderdiniz" },
  claim: { limit: 5, windowSec: 3600, label: "Çok fazla başvuru gönderdiniz" },
} as const;

export type LimitName = keyof typeof LIMITS;

/** İzin verilirse null, sınır aşıldıysa kullanıcıya gösterilecek Türkçe hata metnini döndürür. */
export async function checkRate(name: LimitName, id: string): Promise<string | null> {
  const { limit, windowSec, label } = LIMITS[name];
  const key = `${name}:${id}`;
  const now = Math.floor(Date.now() / 1000);
  const row = await db.rateLimit.findUnique({ where: { key } });
  if (!row || now - row.windowStart >= windowSec) {
    await db.rateLimit.upsert({ where: { key }, create: { key, count: 1, windowStart: now }, update: { count: 1, windowStart: now } });
    if (Math.random() < 0.02) await db.rateLimit.deleteMany({ where: { windowStart: { lt: now - 86400 } } });
    return null;
  }
  if (row.count >= limit) {
    const wait = Math.ceil((row.windowStart + windowSec - now) / 60);
    return `${label}. Lütfen yaklaşık ${wait} dakika sonra tekrar deneyin.`;
  }
  await db.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return null;
}
