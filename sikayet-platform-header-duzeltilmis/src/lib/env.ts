import { getCloudflareContext } from "@opennextjs/cloudflare";

// Ortam değişkeni / secret okuma. Workers'ta değerler (vars + secrets) Cloudflare binding'idir;
// `next dev` içinde .dev.vars de binding olarak gelir. Hepsini tek yerden okuruz.
export function env(name: string): string | undefined {
  const p = process.env[name];
  if (p) return p;
  try {
    const v = (getCloudflareContext().env as unknown as Record<string, unknown>)[name];
    return typeof v === "string" && v ? v : undefined;
  } catch {
    return undefined;
  }
}
