import type { YouTubeChannelVideo } from "@/lib/youtube";

export default function YouTubeChannelVideos({ videos }: { videos: YouTubeChannelVideo[] }) {
  return (
    <section aria-labelledby="youtube-channel-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black tracking-[.25em] text-red-300">RESMÎ YOUTUBE KANALI</p>
          <h2 id="youtube-channel-title" className="mt-1 text-2xl font-black">YouTube yayınlarımız</h2>
          <p className="mt-1 text-xs text-slate-400">Kanalımıza eklenen son videolar otomatik olarak burada listelenir.</p>
        </div>
        <a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noreferrer" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-xs font-extrabold text-red-200 hover:bg-red-500/20">Tüm videoları YouTube’da gör ↗</a>
      </div>
      {videos.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {videos.map((video) => (
            <article key={video.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.035]">
              <div className="aspect-video bg-black">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}`}
                  title={video.title}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
              <div className="p-4">
                <h3 className="line-clamp-2 font-extrabold">{video.title}</h3>
                {video.publishedAt && <p className="mt-2 text-[10px] text-slate-500">{new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(new Date(video.publishedAt))}</p>}
                {video.description && <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-400">{video.description}</p>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-6 text-center">
          <p className="text-sm font-bold text-slate-300">YouTube videoları şu anda alınamadı.</p>
          <p className="mt-1 text-xs text-slate-500">Kanalın herkese açık olduğundan emin ol. YouTube kanalını ziyaret ederek videoları izleyebilirsin.</p>
          <a href="https://youtube.com/@ifsasikayetvar" target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-xl bg-red-600 px-4 py-2.5 text-xs font-black text-white">YouTube kanalını aç ↗</a>
        </div>
      )}
    </section>
  );
}
