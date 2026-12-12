import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Şikâyet Dilekçesi Hazırla",
  description: "Tüketici şikâyetiniz için bilgilerinizi düzenleyerek dilekçe taslağı hazırlayın.",
};

export default function PetitionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
