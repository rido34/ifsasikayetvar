import type { MetadataRoute } from "next";
import { appUrl } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/blog", "/api/uploads/", "/api/logo/", "/api/og/"], disallow: ["/admin", "/api/", "/profil", "/firma-paneli", "/dogrula", "/sifre-sifirla", "/bildirim-tercihi", "/firma-bildirim-iptal"] }],
    sitemap: `${appUrl()}/sitemap.xml`,
    host: appUrl(),
  };
}
