import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, appUrl, bingSiteVerification, googleSiteVerification } from "@/config/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import ComplaintQuickLaunchServer from "@/components/ComplaintQuickLaunchServer";
import GlobalAdRails from "@/components/GlobalAdRails";
import AdSlot from "@/components/AdSlot";

export async function generateMetadata(): Promise<Metadata> {
  const description = `${SITE_NAME}: firmalar hakkındaki şikayetlerini paylaş, firmalar cevap versin.`;
  return {
    metadataBase: new URL(appUrl()),
    applicationName: SITE_NAME,
    title: { default: `${SITE_NAME} - ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
    description,
    alternates: { canonical: "./", languages: { "tr-TR": "./", "x-default": "./" } },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
      shortcut: [{ url: "/logo.svg", type: "image/svg+xml" }],
      apple: [{ url: "/logo.svg", type: "image/svg+xml" }],
    },
    openGraph: {
      type: "website", siteName: SITE_NAME, locale: "tr_TR",
      title: `${SITE_NAME} - ${SITE_TAGLINE}`, description, url: "./",
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
  };
}
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#a90012" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="antialiased min-h-screen flex flex-col">
        <Header />
        <GlobalAdRails />
        <AdSlot slot="global-top" />
        <main className="flex-1">{children}</main>
        <AdSlot slot="global-bottom" />
        <Footer />
        <CookieBanner />
        <ComplaintQuickLaunchServer />
      </body>
    </html>
  );
}
