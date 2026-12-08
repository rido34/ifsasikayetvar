"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!document.cookie.includes("cerez_onay=1")), []);
  if (!show) return null;
  const accept = () => {
    document.cookie = "cerez_onay=1; path=/; max-age=31536000; samesite=lax";
    setShow(false);
  };
  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:flex sm:items-center sm:gap-4">
      <p className="text-sm text-slate-600">
        Sitemiz yalnızca oturum ve tercih için zorunlu çerezler kullanır. Ayrıntılar için{" "}
        <Link href="/yasal/cerez-politikasi" className="text-brand-700 underline">Çerez Politikası</Link>.
      </p>
      <button onClick={accept} className="btn-primary mt-3 w-full shrink-0 sm:mt-0 sm:w-auto">Anladım</button>
    </div>
  );
}
