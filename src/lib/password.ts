// Şifre özeti: Web Crypto PBKDF2-SHA256 (Workers'ta yerleşik, hızlı).
// Workers PBKDF2 için en fazla 100.000 tur destekler.
import { env } from "./env";
const MIN_ITERATIONS = 10_000;
const MAX_ITERATIONS = 100_000;
const iterations = () => Math.min(MAX_ITERATIONS, Math.max(MIN_ITERATIONS, Number(env("PBKDF2_ITERATIONS")) || MAX_ITERATIONS));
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
  // DB'deki hash güvenilir kabul edilmez: tur sayısını ve kodlanmış alanları
  // doğrulamadan PBKDF2 çalıştırmak CPU tüketimiyle hizmet dışı bırakmaya yol açabilir.
  if (typeof password !== "string" || password.length > 100 || typeof stored !== "string" || stored.length > 256) return false;
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2" || !/^\d{1,6}$/.test(parts[1])) return false;
  const iter = Number(parts[1]);
  if (!Number.isSafeInteger(iter) || iter < MIN_ITERATIONS || iter > MAX_ITERATIONS) return false;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(parts[2]) || !/^[A-Za-z0-9+/]+={0,2}$/.test(parts[3])) return false;

  try {
    const salt = unb64(parts[2]);
    const want = unb64(parts[3]);
    if (salt.length !== 16 || want.length !== 32) return false;
    const got = new Uint8Array(await derive(password, salt, iter));
    if (got.length !== want.length) return false;
    let diff = 0;
    for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
    return diff === 0;
  } catch {
    // Bozuk base64 veya Web Crypto hatası girişin güvenli biçimde reddedilmesini sağlar.
    return false;
  }
}
