import Link from "next/link";
import { requireUser } from "@/lib/session";
import { canInteract } from "@/lib/access";
import { SITE_NAME } from "@/config/site";
import { getPriceTl } from "@/lib/verified-server";
import { loadPlans } from "@/lib/plans-server";
import PackagePromo from "@/components/PackagePromo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hoş geldin", robots: { index: false, follow: false } };

/** Kayıttan hemen sonra: paketleri tanıtan, asla engellemeyen karşılama adımı ("Devam et" ile atlanır). */
export default async function Welcome() {
  const user = await requireUser("/hosgeldin");
  const [plans, blueTick] = await Promise.all([loadPlans(), getPriceTl()]);
  const next = canInteract(user) ? "/profil" : "/dogrula-bekleniyor";
  return (
    <div className="bg-gradient-to-br from-[#1d1745] via-[#2a1f6b] to-[#14586b] text-white" data-testid="welcome-page">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="text-center">
          <div className="text-5xl">🎉</div>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Hoş geldin, <span className="bg-gradient-to-r from-amber-300 to-rose-300 bg-clip-text text-transparent">{user.name.split(" ")[0]}</span>!</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200 sm:text-base">{SITE_NAME} üyeliğin <b>ücretsiz</b> ve hazır: şikayet yazabilir, yorum yapabilir, “Bana da oldu” diyebilirsin. İstersen aşağıdaki paketlere de göz at.</p>
        </div>
        <div className="mt-8"><PackagePromo plans={plans} blueTickPrice={blueTick} dark /></div>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link href={next} className="inline-flex w-full max-w-xs items-center justify-center rounded-xl bg-white px-6 py-3.5 text-base font-extrabold text-violet-900 shadow-lg hover:bg-slate-100" data-testid="welcome-continue">Daha sonra / Devam et →</Link>
          <p className="text-xs text-slate-300">Paketlere profilinden ve üst menüdeki “Paketler” bağlantısından her zaman ulaşabilirsin.</p>
        </div>
      </div>
    </div>
  );
}
