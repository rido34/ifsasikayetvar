// Cloudflare MCP bağlayıcısının `execute` aracı için (code = bu dosyanın içeriği, account_id = hesap).
// Gereken izin: "Turnstile Sites Write" (bağlayıcıya Turnstile izni verildikten sonra çalışır).
// Ücretsiz Turnstile widget'ı oluşturur; secret'ı Worker secret'ı olarak yazar. Site anahtarı da secret_text olarak yazılır
// (herkese açık bir değerdir ama secret_text deploy'larda korunur, bu yüzden deploy-config.json'a dokunmak gerekmez).
// Etki: kayıt, giriş, şifremi unuttum, iletişim, yorum ve şikayet formlarında robot doğrulaması açılır. Kapatmak için iki secret'ı silin.
async () => {
  const name = "SikayetHatti";
  const hosts = ["ifsasikayetvar.com", "www.ifsasikayetvar.com", "sikayethatti.sikayethatti.workers.dev"];
  const list = (await cloudflare.request({ method: "GET", path: `/accounts/${accountId}/challenges/widgets` })).result;
  let w = list.find((x) => x.name === name);
  if (!w) w = (await cloudflare.request({ method: "POST", path: `/accounts/${accountId}/challenges/widgets`, body: { name, domains: hosts, mode: "managed", region: "world" } })).result;
  const put = (n, text) => cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/workers/scripts/sikayethatti/secrets`, body: { name: n, text, type: "secret_text" } });
  await put("TURNSTILE_SITEKEY", w.sitekey);
  await put("TURNSTILE_SECRET", w.secret); // oluşturma yanıtında gelir; mevcut widget'ta secret görünmüyorsa rotate_secret kullanın
  return { sitekey: w.sitekey, domains: w.domains, mode: w.mode };
}
