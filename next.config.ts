import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // Prisma'nın workerd sürümü kullanılsın (OpenNext Cloudflare gereği)
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  // Dosyalar sunucu eylemiyle değil, ayrı /api/uploads (POST, tek dosya/istek) ile yüklenir.
  webpack: (config, { dev }) => {
    if (dev) {
      // Yerel D1/R2 durum dosyaları (.wrangler) yeniden derlemeyi tetiklemesin
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/.wrangler/**", "**/.open-next/**", "**/screenshots-preview/**", "**/tests/**", "**/seed-out/**"],
      };
    }
    return config;
  },
};

export default nextConfig;

// `next dev` sırasında yerel D1 + R2 (miniflare) binding'lerini kullanılabilir yapar
initOpenNextCloudflareForDev();
