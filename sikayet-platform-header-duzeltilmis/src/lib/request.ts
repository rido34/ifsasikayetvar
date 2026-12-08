import { headers } from "next/headers";

// 5651 sayılı kanun: içerik ile birlikte IP ve zaman damgası saklanır.
// Cloudflare arkasında gerçek istemci IP'si cf-connecting-ip başlığındadır (sahtelenemez).
export async function clientInfo() {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  const ip = h.get("cf-connecting-ip") || (fwd ? fwd.split(",")[0] : h.get("x-real-ip")) || "127.0.0.1";
  return { ip: ip.trim(), userAgent: h.get("user-agent") || undefined };
}
