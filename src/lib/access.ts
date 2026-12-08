import { mailEnabled } from "@/lib/mail";

// E-posta doğrulaması yalnızca e-posta gönderimi AÇIKSA zorunludur (EMAIL_ENABLED). Kapalıyken eski davranış: doğrulama istenmez.
export const verificationRequired = () => mailEnabled();

/** Şikayet/cevap/yorum/oy/yükleme yapabilir mi? Doğrulanmış kullanıcı her zaman; doğrulanmamış yalnızca doğrulama zorunlu değilse. */
export const canInteract = (u: { emailVerified: Date | boolean | null }) => !!u.emailVerified || !verificationRequired();
