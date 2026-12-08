// Şifre özeti: Web Crypto PBKDF2-SHA256 (Workers'ta yerleşik, hızlı). bcrypt'in saf JS sürümü
// Cloudflare ücretsiz planın 10 ms CPU sınırını aşar. Workers PBKDF2 için en fazla 100.000 tur destekler.
// Varsayılan tur sayısı Workers'ın izin verdiği en yüksek değerdir (100.000). Ücretsiz planın 10 ms CPU sınırına
// takılırsanız PBKDF2_ITERATIONS değişkeniyle düşürebilirsiniz (alt sınır 10.000); tur sayısı her özetin içinde
// saklanır, bu yüzden değiştirmek mevcut şifreleri bozmaz.
import { env } from "./env";
const iterations = () => Math.min(100_000, Math.max(10_000, Number(env("PBKDF2_ITERATIONS")) || 100_000));
const enc = new TextEncoder();

const b64 = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  for (const x of u) s += String.fromCharCode(x);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iter: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter }, key, 256);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const n = iterations();
  return `pbkdf2$${n}$${b64(salt)}$${b64(await derive(password, salt, n))}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, iter, salt, hash] = stored.split("$");
  if (alg !== "pbkdf2") return false;
  const got = new Uint8Array(await derive(password, unb64(salt), Number(iter)));
  const want = unb64(hash);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}
