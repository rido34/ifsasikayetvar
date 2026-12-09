"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { NabizData } from "@/lib/rawdb";

type Ctx = { data: NabizData; fresh: Set<string>; now: number; online: boolean; paused: boolean; setPaused: (v: boolean) => void };
const NabizCtx = createContext<Ctx | null>(null);
export const useNabiz = () => {
  const c = useContext(NabizCtx);
  if (!c) throw new Error("NabizProvider yok");
  return c;
};

/** Sunucudan gelen ilk veriyle başlar; sekme görünürken `interval` ms'de bir /api/nabiz'i yoklar. Yeni gelen kayıtlar `fresh` kümesine girer (animasyon için). */
export default function NabizProvider({ initial, interval = 25000, limit = 8, children }: { initial: NabizData; interval?: number; limit?: number; children: React.ReactNode }) {
  const [data, setData] = useState(initial);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [now, setNow] = useState(() => new Date(initial.now).getTime());
  const [online, setOnline] = useState(true);
  const [paused, setPaused] = useState(false);
  const seen = useRef(new Set<string>([...initial.newest, ...initial.resolved].map((i) => i.id)));
  const resolvedSeen = useRef(new Set<string>(initial.resolved.map((i) => i.id)));
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await fetch(`/api/nabiz?n=${limit}`, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as NabizData;
      const f = new Set<string>();
      for (const i of d.newest) if (!seen.current.has(i.id)) f.add("n:" + i.id);
      for (const i of d.resolved) if (!resolvedSeen.current.has(i.id)) f.add("r:" + i.id);
      for (const i of [...d.newest, ...d.resolved]) seen.current.add(i.id);
      for (const i of d.resolved) resolvedSeen.current.add(i.id);
      setData(d);
      setNow(Date.now());
      setOnline(true);
      if (f.size) {
        setFresh(f);
        setTimeout(() => setFresh(new Set()), 6000);
      }
    } catch {
      setOnline(false);
    } finally {
      busy.current = false;
    }
  }, [limit]);

  useEffect(() => {
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => { if (!document.hidden) void load(); }, interval);
    const vis = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [interval, load, paused]);

  return <NabizCtx.Provider value={{ data, fresh, now, online, paused, setPaused }}>{children}</NabizCtx.Provider>;
}
