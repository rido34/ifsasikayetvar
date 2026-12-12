import type { MetadataRoute } from "next";
import { appUrl } from "@/config/site";
import { sitemapData, blogArticlesForSitemap } from "@/lib/rawdb";
import { LEGAL } from "@/lib/legal";
import { weeksWithData } from "@/lib/weekly";
import { weekRange } from "@/lib/isoweek";

export const dynamic = "force-dynamic";

// D1 tarihleri ISO ("2026-12-04T05:00:00.000Z"), epoch ms ya da "YYYY-MM-DD HH:MM:SS" olabilir.
function when(v: string | null): Date | undefined {
  if (!v) return undefined;
  const d = /^\d+$/.test(v) ? new Date(Number(v)) : new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : v.replace(" ", "T") + "Z");
  return Number.isNaN(d.getTime()) ? undefined : d;
}

// Her istekte güncel: yayındaki tüm şikayetler, firmalar, kategoriler + sabit sayfalar (lastmod ile). Giriş/kayıt gibi arama değeri olmayan sayfalar yok.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl().replace(/\/$/, "");
  const d = await sitemapData().catch(() => ({ complaints: [], companies: [], categories: [], legal: [] }) as Awaited<ReturnType<typeof sitemapData>>);
  const weeks = await weeksWithData().catch(() => []);
  const blogs = await blogArticlesForSitemap().catch(() => []);
  const newest = [...d.complaints.map((c) => when(c.at)?.getTime() ?? 0)].reduce((a, b) => Math.max(a, b), 0);
  const home = newest ? new Date(newest) : undefined;
  const fixed: [string, MetadataRoute.Sitemap[number]["changeFrequency"], number][] = [
    ["", "daily", 1], ["/sikayetler", "hourly", 0.9], ["/firma", "daily", 0.8], ["/firmalar", "daily", 0.8], ["/siralamalar", "daily", 0.7], ["/kategoriler", "weekly", 0.6],
    ["/canli", "hourly", 0.4], ["/sikayet-yaz", "monthly", 0.5], ["/yardim", "monthly", 0.4], ["/mavi-tik", "monthly", 0.4], ["/dikkat", "daily", 0.6], ["/haftalik", "weekly", 0.6], ["/paketler", "monthly", 0.6], ["/iletisim", "yearly", 0.3], ["/icerik-kaldirma", "yearly", 0.2],
  ];
  return [
    ...fixed.map(([p, f, pr]) => ({ url: `${base}${p}`, lastModified: p === "" || p === "/sikayetler" || p === "/firmalar" ? home : undefined, changeFrequency: f, priority: pr })),
    ...Object.keys(LEGAL).map((s) => ({ url: `${base}/yasal/${s}`, changeFrequency: "yearly" as const, priority: 0.2 })),
    ...d.categories.map((c) => ({ url: `${base}/kategori/${c.slug}`, lastModified: when(c.at), changeFrequency: "daily" as const, priority: 0.7 })),
    // Yalnızca verisi olan haftalar (boş haftalar noindex)
    ...weeks.map((w) => { const end = weekRange(w).end; return { url: `${base}/haftalik/${w.slug}`, lastModified: end.getTime() > Date.now() ? home : end, changeFrequency: "weekly" as const, priority: 0.6 }; }),
    ...d.companies.filter((c) => !["diger", "https-www-mobilbahis9332-com", "misafir-firma-onay-bekliyor"].includes(c.slug)).map((c) => ({ url: `${base}/firma/${c.slug}`, lastModified: when(c.at), changeFrequency: "daily" as const, priority: 0.7 })),
    ...d.complaints.map((c) => ({ url: `${base}/sikayet/${c.id}`, lastModified: when(c.at), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...blogs.map((a) => ({ url: `${base}/blog/${a.slug}`, lastModified: when(a.publishedAt), changeFrequency: "monthly" as const, priority: 0.65 })),
  ];
}
