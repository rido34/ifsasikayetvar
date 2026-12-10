/** Repairs legacy malformed same-origin media URLs stored as https://api/<route>. */
export function normalizeAdMediaUrl(value?: string | null): string {
  const url = (value || "").trim();
  const legacy = url.match(/^https?:\/\/api\/(reklam-(?:gorsel|video)\/[a-f0-9]{32}\.(?:jpg|jpeg|png|webp|mp4|mov|webm))$/i);
  return legacy ? `/api/${legacy[1]}` : url;
}
