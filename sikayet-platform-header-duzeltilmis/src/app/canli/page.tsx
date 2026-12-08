import type { Metadata } from "next";
import { nabizData } from "@/lib/rawdb";
import NabizProvider from "@/components/nabiz/NabizProvider";
import { LiveWall } from "@/components/nabiz/Sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Canlı Şikayet Akışı", description: "Yeni yayınlanan firma şikayetlerini ve çözülen şikayetleri canlı izle." };

export default async function Canli() {
  const initial = await nabizData(20);
  return (
    <NabizProvider initial={initial} interval={15000} limit={20}>
      <LiveWall />
    </NabizProvider>
  );
}
