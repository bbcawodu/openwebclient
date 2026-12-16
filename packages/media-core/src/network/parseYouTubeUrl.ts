import type { YouTubeEmbedDescriptor } from './networkStreamTypes.ts';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
]);

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Parses YouTube timestamp query values (`90`, `90s`, `1m30s`, `1h2m3s`) into whole seconds.
 */
export function parseYouTubeTimeParam(raw: string | null | undefined): number {
  if (!raw) return 0;

  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);

  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(trimmed);
  if (!match) return 0;

  const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
  const mins = match[2] ? Number.parseInt(match[2], 10) : 0;
  const secs = match[3] ? Number.parseInt(match[3], 10) : 0;

  return hours * 3600 + mins * 60 + secs;
}

/**
 * Detects and normalizes any standard YouTube URL (`watch`, `youtu.be`, `shorts`, `live`,
 * `embed`, `music.youtube.com`) into a privacy-enhanced `youtube-nocookie.com` embed descriptor.
 */
export function parseYouTubeUrl(
  rawUrl: string,
  options: { autoplay?: boolean; origin?: string | null } = {},
): YouTubeEmbedDescriptor | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  let videoId = '';
  let isLive = false;
  let isShort = false;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    videoId = segments[0] ?? '';
  } else if (segments[0] === 'watch') {
    videoId = parsed.searchParams.get('v') ?? '';
  } else if (segments[0] === 'embed' || segments[0] === 'v') {
    videoId = segments[1] ?? '';
  } else if (segments[0] === 'shorts') {
    videoId = segments[1] ?? '';
    isShort = true;
  } else if (segments[0] === 'live') {
    videoId = segments[1] ?? '';
    isLive = true;
  }

  if (!YOUTUBE_ID_RE.test(videoId)) return null;

  const playlistId = parsed.searchParams.get('list') || null;
  const startSec = parseYouTubeTimeParam(parsed.searchParams.get('t') ?? parsed.searchParams.get('start'));

  const params = new URLSearchParams({
    enablejsapi: '1',
    rel: '0',
    playsinline: '1',
    modestbranding: '1',
  });
  if (options.autoplay) params.set('autoplay', '1');
  if (startSec > 0) params.set('start', String(startSec));
  if (playlistId) params.set('list', playlistId);
  if (options.origin) params.set('origin', options.origin);

  return {
    videoId,
    playlistId,
    startSec,
    isLive,
    isShort,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`,
  };
}
