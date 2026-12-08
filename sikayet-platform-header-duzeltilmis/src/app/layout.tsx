import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, appUrl, bingSiteVerification, googleSiteVerification } from "@/config/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";

export async function generateMetadata(): Promise<Metadata> {
  const description = `${SITE_NAME}: firmalar hakkındaki şikayetlerini paylaş, firmalar cevap versin.`;
  return {
    metadataBase: new URL(appUrl()),
    applicationName: SITE_NAME,
    title: { default: `${SITE_NAME} - ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
    description,
    // Her sayfanın canonical adresi + dil: Türkçe (tr-TR); tek dilli site olduğundan x-default da aynı adrese bakar
    alternates: { canonical: "./", languages: { "tr-TR": "./", "x-default": "./" } },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/logo-64.png", type: "image/png", sizes: "64x64" },
        { url: "/logo-128.png", type: "image/png", sizes: "128x128" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "tr_TR",
      title: `${SITE_NAME} - ${SITE_TAGLINE}`,
      description,
      url: "./",
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#059669" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className={`antialiased min-h-screen flex flex-col`}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
