export type YouTubeChannelVideo = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
};

const CHANNEL_URL = "https://www.youtube.com/@ifsasikayetvar";
const CHANNEL_ID_PATTERN = /UC[a-zA-Z0-9_-]{22}/;

function xmlText(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tag(entry: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = entry.match(new RegExp("<" + escaped + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + escaped + ">"));
  return match ? xmlText(match[1]) : "";
}

function channelIdFromHtml(html: string): string | null {
  const normalized = html.replace(/&amp;/g, "&");
  const patterns = [
    /<link[^>]+type=["']application\/rss\+xml["'][^>]+href=["'][^"']*channel_id=(UC[a-zA-Z0-9_-]{22})/i,
    /<link[^>]+href=["'][^"']*channel_id=(UC[a-zA-Z0-9_-]{22})[^"']*["'][^>]+type=["']application\/rss\+xml["']/i,
    /"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /itemprop=["']channelId["']\s+content=["'](UC[a-zA-Z0-9_-]{22})["']/i,
    /\/channel\/(UC[a-zA-Z0-9_-]{22})/,
    /channel_id=(UC[a-zA-Z0-9_-]{22})/,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match?.[1] && CHANNEL_ID_PATTERN.test(match[1])) return match[1];
  }
  return null;
}

async function resolveChannelId(): Promise<string | null> {
  try {
    const response = await fetch(CHANNEL_URL, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; IFSA-TV/1.0)",
        accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      console.error("[IFSA-TV] YouTube kanal sayfası alınamadı:", response.status);
      return null;
    }
    const channelId = channelIdFromHtml(await response.text());
    if (!channelId) console.error("[IFSA-TV] YouTube kanal kimliği sayfadan çözümlenemedi.");
    return channelId;
  } catch (error) {
    console.error("[IFSA-TV] YouTube kanal kimliği çözümleme hatası:", error);
    return null;
  }
}

export async function getYouTubeChannelVideos(): Promise<YouTubeChannelVideo[]> {
  const channelId = await resolveChannelId();
  if (!channelId) return [];

  try {
    const feedUrl = "https://www.youtube.com/feeds/videos.xml?channel_id=" + encodeURIComponent(channelId);
    const response = await fetch(feedUrl, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; IFSA-TV/1.0)", accept: "application/atom+xml,application/xml,text/xml" },
      next: { revalidate: 300 },
    });
    if (!response.ok) {
      console.error("[IFSA-TV] YouTube RSS akışı alınamadı:", response.status);
      return [];
    }

    const xml = await response.text();
    const entries = [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)];
    const videos = entries.slice(0, 15).flatMap((match) => {
      const entry = match[1];
      const id = tag(entry, "yt:videoId");
      const title = tag(entry, "title");
      const publishedAt = tag(entry, "published");
      const description = tag(entry, "media:description");
      if (!id || !title) return [];
      return [{ id, title, description, publishedAt }];
    });

    if (!videos.length) console.warn("[IFSA-TV] YouTube RSS akışında yayın bulunamadı.");
    return videos;
  } catch (error) {
    console.error("[IFSA-TV] YouTube videoları okunamadı:", error);
    return [];
  }
}
