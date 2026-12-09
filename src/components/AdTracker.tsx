"use client";

import { useEffect, useRef } from "react";

export default function AdTracker({ slot, children }: { slot:string; children:React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || sent.current) return;
    const send = (eventType:"impression"|"click") => {
      const body = JSON.stringify({slot,eventType});
      if (eventType === "click" && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/reklam-etkinlik", new Blob([body],{type:"application/json"}));
      } else {
        void fetch("/api/reklam-etkinlik",{method:"POST",headers:{"content-type":"application/json"},body,keepalive:true}).catch(()=>{});
      }
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= .5) && !sent.current) {
        sent.current = true;
        send("impression");
      }
    },{threshold:[.5]});
    observer.observe(node);
    node.addEventListener("click",()=>send("click"),{once:true});
    return () => observer.disconnect();
  },[slot]);
  return <div ref={ref} data-ad-slot={slot}>{children}</div>;
}
