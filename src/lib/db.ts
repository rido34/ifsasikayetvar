import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "@prisma/client";

// Cloudflare D1 binding'i (wrangler.jsonc → d1_databases → "DB") üzerinden Prisma istemcisi.
// `db` her erişimde güncel istek ortamından istemciyi çözer (Workers'ta global durum güvenli değildir).
const cache = new WeakMap<object, PrismaClient>();

function client(): PrismaClient {
  const { env } = getCloudflareContext();
  const key = env.DB as unknown as object;
  let c = cache.get(key);
  if (!c) {
    c = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    cache.set(key, c);
  }
  return c;
}

export const db = new Proxy({} as PrismaClient, {
  get: (_t, prop) => Reflect.get(client(), prop),
});
