import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "./env";

// Ek depolama (fotoğraf + video): Cloudflare R2 (binding adı "UPLOADS", kova adı "sikayet-uploads"). R2 İSTEĞE BAĞLIDIR:
// binding yoksa veya UPLOADS_ENABLED="false" ise yükleme kapalıdır (form alanı gizlenir,
// sunucu reddeder, /api/uploads 404 döner). `next dev` ve `npm run preview` sırasında yerel (miniflare) R2 kullanılır.
const binding = () => {
  try {
    return (getCloudflareContext().env as unknown as { UPLOADS?: R2Bucket }).UPLOADS;
  } catch {
    return undefined;
  }
};

export function uploadsEnabled(): boolean {
  return env("UPLOADS_ENABLED") !== "false" && !!binding();
}

export async function putUpload(name: string, bytes: Uint8Array, contentType: string) {
  const b = binding();
  if (!b) throw new Error("UPLOADS binding yok");
  await b.put(name, bytes, { httpMetadata: { contentType } });
}

/** Büyük dosyayı belleğe almadan R2'ye akıtır. `head` = akıştan önce okunmuş ilk parça. Toplam bayt = length olmalı. */
export async function putUploadStream(name: string, head: Uint8Array, rest: ReadableStreamDefaultReader<Uint8Array>, length: number, contentType: string) {
  const b = binding();
  if (!b) throw new Error("UPLOADS binding yok");
  const FLS = (globalThis as unknown as { FixedLengthStream?: new (n: number) => { readable: ReadableStream; writable: WritableStream } }).FixedLengthStream;
  if (!FLS) {
    // FixedLengthStream yoksa (yerel Node geliştirme): belleğe topla
    const parts: Uint8Array[] = [head];
    for (;;) { const { done, value } = await rest.read(); if (done) break; parts.push(value); }
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    if (out.length !== length) throw new Error("Gövde uzunluğu uyuşmuyor");
    await b.put(name, out, { httpMetadata: { contentType } });
    return;
  }
  const { readable, writable } = new FLS(length);
  const putP = b.put(name, readable, { httpMetadata: { contentType } });
  const pump = (async () => {
    const w = writable.getWriter();
    try {
      await w.write(head);
      for (;;) { const { done, value } = await rest.read(); if (done) break; await w.write(value); }
      await w.close();
    } catch (e) { await w.abort(e).catch(() => {}); throw e; }
  })();
  await Promise.all([putP, pump]);
}

export async function getUpload(name: string, range?: { offset: number; length: number }) {
  if (!uploadsEnabled()) return null;
  return binding()!.get(name, range ? { range } : undefined);
}

export async function deleteUpload(name: string) {
  const b = binding();
  if (!b) return;
  await b.delete(name);
}
