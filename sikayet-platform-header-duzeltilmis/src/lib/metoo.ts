// "Bana da oldu" etiketleri ve yazara bildirim kararı (saf; test edilebilir).
export const METOO_NOTIFY_GAP_MS = 6 * 3600 * 1000;
const MILESTONES = new Set([1, 5, 10, 25, 50, 100, 200, 500, 1000]);

export function shouldNotifyMeToo(opts: { count: number; notifiedCount: number; notifiedAt: string | Date | null; now?: number }): boolean {
  const added = opts.count - opts.notifiedCount;
  if (opts.count < 1 || added < 1) return false;
  if (!opts.notifiedAt) return true;
  if (MILESTONES.has(opts.count)) return true;
  const last = typeof opts.notifiedAt === "string" ? Date.parse(opts.notifiedAt) : opts.notifiedAt.getTime();
  return (opts.now ?? Date.now()) - last >= METOO_NOTIFY_GAP_MS;
}

export function meTooNotifyText(title: string, count: number, added: number): { title: string; body: string } {
  const short = title.length > 80 ? title.slice(0, 77) + "…" : title;
  if (count === 1 || added <= 1) {
    return { title: "Bana da oldu", body: `Bir üye “${short}” başlıklı şikayetinize “Bana da oldu” dedi. Toplam ${count}.` };
  }
  return { title: "Bana da oldu", body: `${added} kişi daha “${short}” başlıklı şikayetinize “Bana da oldu” dedi. Toplam ${count}.` };
}
