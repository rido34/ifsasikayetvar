"use client";
import { useRouter } from "next/navigation";

export default function LogoutForm(props: { className?: string; buttonClassName?: string }) {
  const router = useRouter();
  return (
    <form
      action="/api/cikis"
      method="post"
      className={props.className}
      data-testid="logout-form"
      onSubmit={(e) => {
        // Mobil menüdeki parent onClick menüyü kapatıp formu sökmesin.
        e.stopPropagation();
        e.preventDefault();
        const go = async () => {
          try {
            await fetch("/api/cikis", {
              method: "POST",
              credentials: "same-origin",
              redirect: "manual",
              signal: AbortSignal.timeout(8000),
            });
          } catch { /* yönlendirme yine yapılacak */ }
          router.refresh();
          window.location.replace("/");
        };
        void go();
      }}
    >
      <button type="submit" className={props.buttonClassName} data-testid="logout">
        Çıkış
      </button>
    </form>
  );
}
