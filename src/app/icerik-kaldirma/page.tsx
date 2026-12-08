import { CONTACT_PUBLIC_EMAIL, REMOVAL_REASONS, SUPPORT_EMAIL } from "@/config/site";
import { LawyerNotice } from "@/components/Notice";
import RemovalForm from "@/components/forms/RemovalForm";

export const metadata = { title: "İçerik Kaldırma Talebi" };

export default async function Removal({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <LawyerNotice />
      <h1 className="text-3xl font-extrabold">İçerik Kaldırma Talebi</h1>
      <p className="mt-2 text-sm text-slate-600">
        Bir şikayetin kişilik haklarınızı ihlal ettiğini veya kişisel verilerinizi içerdiğini düşünüyorsanız bu formu doldurun.
        5651 sayılı Kanun kapsamında talepler en geç 24 saat içinde incelenir. Talepler <b>{CONTACT_PUBLIC_EMAIL}</b> veya <b>{SUPPORT_EMAIL}</b> adreslerine de iletilir;
        resmi yazışmalarınızı bu adreslere gönderebilirsiniz.
      </p>
      <div className="mt-6"><RemovalForm reasons={REMOVAL_REASONS} defaultUrl={link} /></div>
    </div>
  );
}
