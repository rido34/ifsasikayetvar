import { deleteAttachment } from "@/app/actions/admin";

export type Att = { id: string; name: string; kind: string };

/** Şikayet ekleri: fotoğraflar ızgarada, video oynatıcıda. `adminBack` verilirse yönetici için "Sil" düğmesi gösterilir. */
export default function Attachments({ items, adminBack, compact = false }: { items: Att[]; adminBack?: string; compact?: boolean }) {
  if (!items.length) return null;
  const photos = items.filter((a) => a.kind === "PHOTO");
  const videos = items.filter((a) => a.kind === "VIDEO");
  const del = (a: Att) =>
    adminBack ? (
      <form action={deleteAttachment} className="mt-1">
        <input type="hidden" name="id" value={a.id} />
        <input type="hidden" name="back" value={adminBack} />
        <button className="text-xs font-semibold text-rose-600 hover:underline" data-testid="delete-attachment">🗑 Eki sil</button>
      </form>
    ) : null;
  return (
    <div className={compact ? "mt-3 space-y-3" : "mt-6 space-y-4"} data-testid="attachments">
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {photos.map((a) => (
            <div key={a.id}>
              <a href={`/api/uploads/${a.name}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/uploads/${a.name}`} alt="Şikayete eklenen fotoğraf" loading="lazy" className={`${compact ? "max-h-40" : "max-h-72"} rounded-xl border border-slate-200 object-contain`} />
              </a>
              {del(a)}
            </div>
          ))}
        </div>
      )}
      {videos.map((a) => (
        <div key={a.id}>
          <video controls playsInline preload="metadata" src={`/api/uploads/${a.name}#t=0.001`} className={`${compact ? "max-h-56" : "max-h-96"} w-full max-w-xl rounded-xl border border-slate-200 bg-black`} />
          {del(a)}
        </div>
      ))}
    </div>
  );
}
