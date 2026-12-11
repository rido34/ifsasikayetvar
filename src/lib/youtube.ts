export type YouTubeChannelVideo = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
};

const CHANNEL_URL = "https://www.youtube.com/@ifsasikayetvar";
const CHANNEL_ID_PATTERN = /UC[a-zA-Z0-9_-]{22}/;
const YOUTUBE_HEADERS = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/atom+xml,application/xml,text/xml",
};

function decodeHtml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\\u0026/g, "&")
    .replace(/\\u003d/g, "=")
    .trim();
}

function channelIdFromHtml(html: string): string | null {
  const normalized = html.replace(/&amp;/g, "&");
  const patterns = [
    /"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /channel_id=(UC[a-zA-Z0-9_-]{22})/,
    /\/channel\/(UC[a-zA-Z0-9_-]{22})/,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match?.[1] && CHANNEL_ID_PATTERN.test(match[1])) return match[1];
  }
  return null;
}

function extractJsonObject(source: string, start: number): string | null {
  const open = source.indexOf("{", start);
  if (open < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = open; i < source.length; i++) {
    const char = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return source.slice(open, i + 1);
  }
  return null;
}

function textFromRuns(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as { simpleText?: string; runs?: Array<{ text?: string }> };
  return record.simpleText || record.runs?.map((run) => run.text || "").join("") || "";
}

function videosFromChannelHtml(html: string): YouTubeChannelVideo[] {
  const videos: YouTubeChannelVideo[] = [];
  const seen = new Set<string>();
  let cursor = 0;
  while (videos.length < 15) {
    const marker = html.indexOf('"videoRenderer":', cursor);
    if (marker < 0) break;
    cursor = marker + 16;
    const raw = extractJsonObject(html, cursor);
    if (!raw) continue;
    try {
      const item = JSON.parse(raw) as {
        videoId?: string;
        title?: unknown;
        descriptionSnippet?: unknown;
        publishedTimeText?: unknown;
        publishedTime?: string;
      };
      if (!item.videoId || seen.has(item.videoId)) continue;
      const title = textFromRuns(item.title);
      if (!title) continue;
      seen.add(item.videoId);
      videos.push({
        id: item.videoId,
        title,
        description: textFromRuns(item.descriptionSnippet),
        publishedAt: item.publishedTime || textFromRuns(item.publishedTimeText),
      });
    } catch {
      // Ignore malformed renderer fragments and continue scanning the page.
    }
  }
  return videos;
}

function videosFromFeed(xml: string): YouTubeChannelVideo[] {
  const entries = [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)];
  return entries.slice(0, 15).flatMap((match) => {
    const entry = match[1];
    const id = entry.match(/<yt:videoId>([\s\S]*?)<\/yt:videoId>/)?.[1]?.trim();
    const title = entry.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>([\s\S]*?)<\/published>/)?.[1]?.trim() || "";
    const description = entry.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] || "";
    if (!id || !title) return [];
    return [{ id, title: decodeHtml(title), description: decodeHtml(description), publishedAt }];
  });
}

export async function getYouTubeChannelVideos(): Promise<YouTubeChannelVideo[]> {
  try {
    // Fetch the channel's videos page once. It provides both the channel ID and
    // server-rendered video cards, so the page parser remains a fallback if RSS fails.
    const pageResponse = await fetch(CHANNEL_URL + "/videos?hl=en", {
      headers: YOUTUBE_HEADERS,
      next: { revalidate: 300 },
    });
    if (!pageResponse.ok) {
      console.error("[IFSA-TV] YouTube kanal sayfası alınamadı:", pageResponse.status);
      return [];
    }

    const html = await pageResponse.text();
    const channelId = channelIdFromHtml(html);
    const pageVideos = videosFromChannelHtml(html);

    if (channelId) {
      try {
        const feedUrl = "https://www.youtube.com/feeds/videos.xml?channel_id=" + encodeURIComponent(channelId);
        const feedResponse = await fetch(feedUrl, {
          headers: YOUTUBE_HEADERS,
          next: { revalidate: 300 },
        });
        if (feedResponse.ok) {
          const feedVideos = videosFromFeed(await feedResponse.text());
          if (feedVideos.length) return feedVideos;
          console.warn("[IFSA-TV] RSS boş döndü; kanal sayfası verisi kullanılacak.");
        } else {
          console.warn("[IFSA-TV] YouTube RSS başarısız:", feedResponse.status, "- kanal sayfası yedeği kullanılacak.");
        }
      } catch (error) {
        console.warn("[IFSA-TV] YouTube RSS hatası; kanal sayfası yedeği kullanılacak:", error);
      }
    } else {
      console.warn("[IFSA-TV] Kanal kimliği HTML içinden bulunamadı; sayfa kartları kullanılacak.");
    }

    if (pageVideos.length) return pageVideos;
    console.error("[IFSA-TV] RSS ve kanal sayfasından video alınamadı.");
    return [];
  } catch (error) {
    console.error("[IFSA-TV] YouTube videoları okunamadı:", error);
    return [];
  }
}
