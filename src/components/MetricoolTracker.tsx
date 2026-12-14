"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    beTracker?: { t: (options: { hash: string }) => void };
    __metricoolTrackerLoading?: boolean;
  }
}

const HASH = "6992493b5921a196c7bd3a4cbb77aa08";
const hasAnalyticsConsent = () => document.cookie.split(";").some(cookie => cookie.trim() === "cerez_analitik=1");

export default function MetricoolTracker() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    if (!hasAnalyticsConsent()) return;
    let cancelled = false;
    const track = () => {
      if (!cancelled && hasAnalyticsConsent()) window.beTracker?.t({ hash: HASH });
    };
    if (window.beTracker) {
      track();
    } else {
      let script = document.getElementById("metricool-tracker") as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = "metricool-tracker";
        script.type = "text/javascript";
        script.src = "https://tracker.metricool.com/resources/be.js";
        script.onload = track;
        document.head.appendChild(script);
      } else {
        script.addEventListener("load", track, { once: true });
      }
    }
    return () => { cancelled = true; };
  }, [pathname]);

  useEffect(() => {
    const onPreferencesUpdated = () => {
      if (!hasAnalyticsConsent()) return;
      if (window.beTracker) window.beTracker.t({ hash: HASH });
      else {
        const existing = document.getElementById("metricool-tracker");
        if (!existing) {
          const script = document.createElement("script");
          script.id = "metricool-tracker";
          script.src = "https://tracker.metricool.com/resources/be.js";
          script.onload = () => window.beTracker?.t({ hash: HASH });
          document.head.appendChild(script);
        }
      }
    };
    window.addEventListener("cookie-preferences-updated", onPreferencesUpdated);
    return () => window.removeEventListener("cookie-preferences-updated", onPreferencesUpdated);
  }, []);
  return null;
}
