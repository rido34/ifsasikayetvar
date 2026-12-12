import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    absolute: "Şikayet Dilekçesi Oluştur — Tüketici Hakem Heyeti | İfşa Şikayetvar",
  },
  description:
    "Derdinizi yazın, Tüketici Hakem Heyeti'ne verilebilecek resmî dilekçeniz 2 dakikada hazır olsun. Ücretsiz, üyelik gerekmez.",
  alternates: {
    canonical: "https://ifsasikayetvar.com/dilekce",
  },
};

export default function PetitionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
