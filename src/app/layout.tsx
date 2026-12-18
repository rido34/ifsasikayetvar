import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, appUrl, bingSiteVerification, googleSiteVerification } from "@/config/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import ComplaintQuickLaunchServer from "@/components/ComplaintQuickLaunchServer";
import SiteChrome from "@/components/SiteChrome";
import SessionActivityTracker from "@/components/SessionActivityTracker";
import MetricoolTracker from "@/components/MetricoolTracker";

export async function generateMetadata(): Promise<Metadata> {
  const description = `${SITE_NAME}, tüketici şikayetlerini paylaşabileceğin, firma yanıtlarını ve çözüme kavuşan müşteri deneyimlerini takip edebileceğin çevrim içi şikayet platformudur.`;
  return {
    metadataBase: new URL(appUrl()),
    applicationName: SITE_NAME,
    title: { default: `${SITE_NAME} | Şikayet Sitesi ve Firma Şikayetleri`, template: `%s | ${SITE_NAME}` },
    keywords: ["İFŞA Şikayetvar", "İfşa Şikayet Var", "ifsasikayetvar", "şikayet sitesi", "firma şikayetleri", "tüketici şikayet platformu", "müşteri şikayetleri", "firma yorumları", "firma cevapları", "çözülen şikayetler", "tüketici deneyimleri"],
    description,
    alternates: { canonical: "./", languages: { "tr-TR": "./", "x-default": "./" } },
    manifest: "/manifest.webmanifest",
    icons: { icon: [{ url: "/favicon.ico", type: "image/x-icon" }, { url: "/logo.svg", type: "image/svg+xml" }], shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }], apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }] },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "tr_TR", title: `${SITE_NAME} | Şikayet Sitesi ve Firma Şikayetleri`, description, url: "./", images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: SITE_NAME }] },
    twitter: { card: "summary_large_image", title: `${SITE_NAME} | Şikayet Sitesi ve Firma Şikayetleri`, description, images: ["/og-image.jpg"] },
  };
}
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#a90012" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body className="antialiased min-h-screen flex flex-col">
    <SessionActivityTracker />
    <MetricoolTracker />
    <SiteChrome area="header" header={<Header />} />
    <main className="flex-1">{children}</main>
    <SiteChrome area="footer" footer={<Footer />} quickLaunch={<ComplaintQuickLaunchServer />} />
    <CookieBanner />
  </body></html>;
}
