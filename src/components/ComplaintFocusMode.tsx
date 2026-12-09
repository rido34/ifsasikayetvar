"use client";

import { useEffect, useState, type ReactNode } from "react";

export default function ComplaintFocusMode({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("complaint-focus-mode", active);
    return () => document.body.classList.remove("complaint-focus-mode");
  }, [active]);

  return (
    <div className={active ? "complaint-focus-shell is-active" : "complaint-focus-shell"}>
      {children}
      <button
        type="button"
        onClick={() => setActive((value) => !value)}
        aria-pressed={active}
        aria-label={active ? "Odak modunu kapat, normal görünüme dön" : "Sadece şikâyet yazma ekranını göster"}
        title={active ? "Normal görünüme dön" : "Şikâyet yazma odak modu"}
        className="complaint-focus-toggle"
      >
        <span aria-hidden="true" className="text-[1.35rem] leading-none">{active ? "↩" : "✦"}</span>
        <span className="sr-only">{active ? "Normal görünüme dön" : "Odak modunu aç"}</span>
      </button>
      {active && <div className="complaint-focus-hint" role="status">Odak modu açık · Yalnızca şikâyet formu görünür</div>}
    </div>
  );
}
