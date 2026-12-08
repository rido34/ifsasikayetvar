import { INDEXNOW_KEY, appUrl } from "@/config/site";

// IndexNow: yeni yayınlanan şikayet adresini Bing/Yandex/Seznam/Naver'a bildirir (Google IndexNow kullanmaz; Google için sitemap.xml yeterli).
// Yalnızca gerçek alan adında çalışır (yerel geliştirmede/workers.dev'de gönderilmez). Hata olursa sessizce geçer: yayın işlemini asla engellemez.
export async function pingIndexNow(paths: string[]): Promise<void> {
  try {
    const base = new URL(appUrl());
    if (base.hostname !== "ifsasikayetvar.com") return;
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: base.hostname, key: INDEXNOW_KEY, keyLocation: `${base.origin}/${INDEXNOW_KEY}.txt`, urlList: paths.map((p) => `${base.origin}${p}`) }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* bildirim başarısız: sitemap.xml zaten yedek */
  }
}
