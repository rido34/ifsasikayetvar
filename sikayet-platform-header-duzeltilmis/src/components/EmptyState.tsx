import Link from "next/link";
import type { ReactNode } from "react";

/** Boş liste durumu: ikon, başlık, açıklama ve "Şikayet yaz" çağrısı (+ isteğe bağlı ikincil bağlantı). */
export default function EmptyState({ icon, title, children, secondary }: { icon: string; title: string; children?: ReactNode; secondary?: { href: string; label: string } }) {
  return (
    <div className="card px-6 py-12 text-center" data-testid="empty-state">
      <div className="text-5xl" aria-hidden>{icon}</div>
      <h2 className="mt-3 text-lg font-extrabold text-slate-900">{title}</h2>
      {children && <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">{children}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link href="/sikayet-yaz" className="btn-primary">✍️ Şikayet yaz</Link>
        {secondary && <Link href={secondary.href} className="btn-outline">{secondary.label}</Link>}
      </div>
    </div>
  );
}
