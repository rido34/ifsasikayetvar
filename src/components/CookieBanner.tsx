"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!document.cookie.includes("cerez_tercih=")), []);
  const choose = (analytics: boolean) => {
    document.cookie = "cerez_onay=1; path=/; max-age=31536000; samesite=lax";
    document.cookie = `cerez_tercih=${analytics ? "all" : "necessary"}; path=/; max-age=31536000; samesite=lax`;
    if (analytics) {
      document.cookie = "cerez_analitik=1; path=/; max-age=31536000; samesite=lax";
    } else {
      document.cookie = "cerez_analitik=; path=/; max-age=0; samesite=lax";
    }
    setShow(false);
    window.dispatchEvent(new Event("cookie-preferences-updated"));
  };
  if (!show) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-[300] mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:flex sm:items-center sm:gap-4">
      <p className="text-sm text-slate-600">
        Sitemiz zorunlu çerezlerin yanında, yalnızca izin vermeniz hâlinde ziyaret istatistiklerini ölçmek için Metricool analitik çerezlerini kullanır. Tercihinizi istediğiniz zaman Çerez Politikası üzerinden yönetebilirsiniz.{" "}
        <Link href="/yasal/cerez-politikasi" className="text-brand-700 underline">Çerez Politikası</Link>.
      </p>
      <div className="mt-3 flex shrink-0 flex-col gap-2 sm:mt-0">
        <button onClick={() => choose(true)} className="btn-primary w-full">Tümünü kabul et</button>
        <button onClick={() => choose(false)} className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Yalnızca zorunlu</button>
      </div>
    </div>
  );
}
