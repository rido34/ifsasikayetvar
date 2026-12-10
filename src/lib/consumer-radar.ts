export type RadarDirection = "up" | "down" | "new" | "flat";
export function radarTrend(current: number, previous: number): { direction: RadarDirection; changePercent: number | null } {
  if (current === previous) return { direction: "flat", changePercent: 0 };
  if (previous === 0) return { direction: "new", changePercent: null };
  return { direction: current > previous ? "up" : "down", changePercent: Math.round(((current - previous) / previous) * 100) };
}
