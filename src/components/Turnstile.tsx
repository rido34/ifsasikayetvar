"use client";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
    __tsLoading?: Promise<void>;
  }
}

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  if (!window.__tsLoading) {
    window.__tsLoading = new Promise<void>((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = () => res();
      s.onerror = () => { window.__tsLoading = undefined; rej(new Error("turnstile")); };
      document.head.appendChild(s);
    });
  }
  return window.__tsLoading;
}

/** Form içinde durur; "cf-turnstile-response" gizli alanını doldurur. `resetKey` değişince (ör. form sonucu) yeni jeton alır. */
export default function Turnstile({ siteKey, resetKey }: { siteKey?: string; resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | undefined>(undefined);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!siteKey) return;
    let dead = false;
    loadScript().then(() => {
      if (dead || !box.current || !window.turnstile || id.current) return;
      id.current = window.turnstile.render(box.current, {
        sitekey: siteKey,
        language: "tr",
        callback: (t: string) => setToken(t),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
    }).catch(() => {});
    return () => {
      dead = true;
      if (id.current && window.turnstile) window.turnstile.remove(id.current);
      id.current = undefined;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetKey === undefined || !id.current || !window.turnstile) return;
    setToken("");
    window.turnstile.reset(id.current);
  }, [resetKey]);

  if (!siteKey) return null;
  return (
    <div>
      <div ref={box} data-testid="turnstile" />
      <input type="hidden" name="cf-turnstile-response" value={token} readOnly />
    </div>
  );
}
