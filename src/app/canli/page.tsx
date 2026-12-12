import type { Metadata } from "next";
import { nabizData } from "@/lib/rawdb";
import NabizProvider from "@/components/nabiz/NabizProvider";
import { LiveWall } from "@/components/nabiz/Sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Canlı Şikâyet Akışı, Tüketici Gündemi ve İFŞA TV",
  description: "Yayınlanan şikâyetleri ve çözülen sorunları canlı takip et. Haftanın yükselen firmalarını, firma yanıtlarını, tüketici gündemini, resmî rehberleri ve İFŞA TV yayınlarını keşfet.",
  keywords: ["canlı şikâyet akışı", "firma şikâyetleri", "çözülen şikâyetler", "tüketici gündemi", "tüketici hakları", "İFŞA TV"],
  openGraph: {
    title: "İFŞA Canlı · Şikâyetler, Çözümler ve Tüketici Gündemi",
    description: "Canlı şikâyet akışı, çözülen sorunlar, firma yanıtları ve tüketici yayın merkezi.",
    type: "website",
    url: "https://ifsasikayetvar.com/canli",
  },
};

export default async function Canli() {
  const initial = await nabizData(20);
  return (
    <NabizProvider initial={initial} interval={10000} limit={20}>
      <LiveWall />
    </NabizProvider>
  );
}
