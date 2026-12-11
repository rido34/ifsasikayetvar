"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY = "ifsa_activity_session";
export default function SessionActivityTracker() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    let sessionKey = sessionStorage.getItem(KEY);
    if (!sessionKey) {
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      sessionKey = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem(KEY, sessionKey);
    }
    let lastActivity = Date.now();
    let busy = false;
    const mark = () => { lastActivity = Date.now(); };
    const send = async () => {
      if (document.visibilityState !== "visible" || Date.now() - lastActivity > 120000 || busy) return;
      busy = true;
      try { await fetch("/api/analytics/heartbeat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionKey, path: pathname }), keepalive: true }); }
      catch { /* analytics must never interrupt the site */ }
      finally { busy = false; }
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach(event => window.addEventListener(event, mark, { passive: true }));
    const timer = window.setInterval(send, 30000);
    const visible = () => { if (document.visibilityState === "visible") { mark(); void send(); } };
    document.addEventListener("visibilitychange", visible);
    mark(); void send();
    return () => { window.clearInterval(timer); events.forEach(event => window.removeEventListener(event, mark)); document.removeEventListener("visibilitychange", visible); };
  }, [pathname]);
  return null;
}
