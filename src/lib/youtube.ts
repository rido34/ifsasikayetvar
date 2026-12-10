export type YouTubeChannelVideo = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
};

const CHANNEL_URL = "https://www.youtube.com/@ifsasikayetvar";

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
  const match = entry.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">"));
  return match ? xmlText(match[1]) : "";
}

async function resolveChannelId(): Promise<string | null> {
  try {
    const response = await fetch(CHANNEL_URL, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; IFSA-TV/1.0)" },
      next: { revalidate: 86400 },
    });
    if (!response.ok) return null;
    const html = await response.text();
    const patterns = [
      /"channelId":"(UC[a-zA-Z0-9_-]{22})"/,
      /"externalId":"(UC[a-zA-Z0-9_-]{22})"/,
      /itemprop="channelId" content="(UC[a-zA-Z0-9_-]{22})"/,
      /feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/,
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return match[1];
    }
    return null;
  } catch {
    return null;
  }
}

export async function getYouTubeChannelVideos(): Promise<YouTubeChannelVideo[]> {
  const channelId = await resolveChannelId();
  if (!channelId) return [];
  try {
    const response = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      { next: { revalidate: 900 } },
    );
    if (!response.ok) return [];
    const xml = await response.text();
    const entries = [...xml.matchAll(/<entry>([\\s\\S]*?)<\\/entry>/g)];
    return entries.slice(0, 15).flatMap((match) => {
      const entry = match[1];
      const id = tag(entry, "yt:videoId");
      const title = tag(entry, "title");
      const publishedAt = tag(entry, "published");
      const description = tag(entry, "media:description");
      if (!id || !title) return [];
      return [{ id, title, description, publishedAt }];
    });
  } catch {
    return [];
  }
}
