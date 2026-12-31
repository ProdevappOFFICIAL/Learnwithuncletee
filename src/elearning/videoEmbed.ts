export interface ParsedVideo {
  kind: 'youtube' | 'vimeo' | 'file' | 'unknown';
  sourceUrl: string;
  id?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export const parseVideoUrl = (value?: string | null): ParsedVideo | null => {
  const sourceUrl = String(value ?? '').trim();
  if (!sourceUrl) return null;
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (YOUTUBE_HOSTS.has(host)) {
    let id = '';
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (url.pathname === '/watch') {
      id = url.searchParams.get('v') ?? '';
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live', 'v'].includes(parts[0] ?? '')) id = parts[1] ?? '';
    }
    id = id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) return { kind: 'unknown', sourceUrl };
    return {
      kind: 'youtube',
      sourceUrl,
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const id = parts[0] === 'video' ? parts[1] : parts[0];
    if (!id || !/^\d+$/.test(id)) return { kind: 'unknown', sourceUrl };
    return {
      kind: 'vimeo',
      sourceUrl,
      id,
      embedUrl: `https://player.vimeo.com/video/${id}`,
    };
  }
  if (/\.(mp4|webm|ogg|ogv|mov)(\?.*)?$/i.test(url.pathname)) {
    return { kind: 'file', sourceUrl };
  }
  return { kind: 'unknown', sourceUrl };
};
