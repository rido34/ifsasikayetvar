"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import ComplaintForm from "@/components/forms/ComplaintForm";
import Link from "next/link";

type Category = { id: string; name: string; icon: string; slug?: string; groupName?: string | null };
type Company = { id: string; name: string };

export default function ComplaintQuickLaunch({
  categories,
  initialCompany = null,
  uploadsEnabled,
  siteKey,
  defaultAnonymous,
  maxPhotos,
  guestMode,
  canWrite,
}: {
  categories: Category[];
  initialCompany?: Company | null;
  uploadsEnabled: boolean;
  siteKey?: string;
  defaultAnonymous: boolean;
  maxPhotos: number;
  guestMode: boolean;
  canWrite: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (pathname === "/sikayet-yaz" || pathname === "/") return null;

  return (
    <>
      {open && (
        <div className="complaint-quick-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section className="complaint-quick-dialog" role="dialog" aria-modal="true" aria-label="Hızlı şikâyet yaz">
            <div className="complaint-quick-heading">
              <div>
                <span className="complaint-quick-eyebrow">İFŞA ŞİKAYETVAR · GÜVENLİ ALAN</span>
                <h2>Sesini duyur.</h2>
                <p>Yaşadığını anlat, gerisini adım adım birlikte tamamla.</p>
              </div>
              <button type="button" className="complaint-quick-close" onClick={() => setOpen(false)} aria-label="Formu kapat">×</button>
            </div>
            <div className="complaint-quick-content">
              {canWrite ? (
                <ComplaintForm categories={categories} initialCompany={initialCompany} uploadsEnabled={uploadsEnabled} siteKey={siteKey} defaultAnonymous={defaultAnonymous} maxPhotos={maxPhotos} guestMode={guestMode} />
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-white p-6 text-sm">
                  <h3 className="text-lg font-bold text-slate-900">E-posta doğrulaması gerekiyor</h3>
                  <p className="mt-2 text-slate-600">Şikâyet yazabilmek için önce e-posta adresinizi doğrulamalısınız.</p>
                  <Link href="/dogrula-bekleniyor" className="mt-4 inline-flex font-semibold text-emerald-700 underline">Doğrulama sayfasına git →</Link>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      <button
        type="button"
        className={open ? "complaint-quick-launch is-open" : "complaint-quick-launch"}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Şikâyet formunu kapat" : "Şikâyet yaz"}
        title={open ? "Kapat" : "Şikâyet yaz"}
      >
        <span className="complaint-quick-icon" aria-hidden="true">{open ? "×" : "✍"}</span>
        <span className="complaint-quick-label">{open ? "Kapat" : "Şikâyet Yaz"}</span>
      </button>
    </>
  );
}
