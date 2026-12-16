import type { JsonHttpRequest, SkipSegment } from '@openwebclient/backend-contract/types';

/** Minimal Jellyfin media stream descriptor returned inside `MediaSources[].MediaStreams`. */
export interface JellyfinMediaStream {
  readonly Type?: string;
  readonly Codec?: string;
  readonly Language?: string;
  readonly DisplayTitle?: string;
  readonly Index?: number;
  readonly DeliveryUrl?: string;
  readonly IsDefault?: boolean;
  readonly Path?: string;
}

/** Minimal Jellyfin `MediaSources[0]` descriptor returned by `/Items/{id}/PlaybackInfo`. */
export interface JellyfinMediaSource {
  readonly Id?: string;
  readonly Container?: string;
  readonly SupportsDirectPlay?: boolean;
  readonly SupportsDirectStream?: boolean;
  readonly TranscodingUrl?: string;
  readonly TranscodeReasons?: ReadonlyArray<string>;
  readonly MediaStreams?: ReadonlyArray<JellyfinMediaStream>;
}

/** Extracted Direct Play / transcode diagnostics surfaced in `<sbc-qos-hud>`. */
export interface DirectPlayDiagnostics {
  readonly playMethod: 'DirectPlay' | 'DirectStream' | 'Transcode';
  readonly transcodeReasons: string[];
  readonly container: string | undefined;
  readonly videoCodec: string | undefined;
  readonly audioCodec: string | undefined;
}

/** Extracted anime ASS/SSA subtitle stream URL and embedded font attachment URLs for JASSUB. */
export interface JellyfinSubtitleAssets {
  readonly assSubtitleUrl: string | null;
  readonly fontAttachmentUrls: string[];
}

interface RawMediaSegmentsResponse {
  Items?: ReadonlyArray<{ Type?: string; StartTicks?: number; EndTicks?: number }>;
}

interface RawIntroSkipperResponse {
  IntroStart?: number;
  IntroEnd?: number;
  CreditsStart?: number;
  CreditsEnd?: number;
}

const TICKS_PER_SECOND = 10_000_000;
const FONT_EXT_RE = /\.(ttf|otf|woff|woff2|ttc)$/i;

function normalizeSegmentLabel(rawType: string | undefined): string {
  const lowered = String(rawType || 'intro').toLowerCase();
  if (lowered.includes('recap')) return 'Skip Recap';
  if (lowered.includes('outro') || lowered.includes('credit')) return 'Skip Credits';
  if (lowered.includes('commercial') || lowered.includes('ad')) return 'Skip Ad';
  if (lowered.includes('preview')) return 'Skip Preview';

  return 'Skip Intro';
}

function buildAbsoluteUrl(origin: string, maybeRelative: string): string {
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;

  return `${origin}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
}

export function extractDirectPlayDiagnostics(
  source: JellyfinMediaSource,
  streams: ReadonlyArray<JellyfinMediaStream>,
): DirectPlayDiagnostics {
  const playMethod = source.SupportsDirectPlay
    ? 'DirectPlay'
    : source.SupportsDirectStream
      ? 'DirectStream'
      : 'Transcode';

  const reasons = new Set<string>(source.TranscodeReasons ?? []);
  if (source.TranscodingUrl) {
    try {
      const parsed = new URL(source.TranscodingUrl, 'http://localhost');
      const raw = parsed.searchParams.get('TranscodeReasons') ?? '';
      for (const token of raw.split(',').map((s) => s.trim()).filter(Boolean)) {
        reasons.add(token);
      }
    } catch {
      // Ignore malformed relative transcode URL query parameters
    }
  }

  const videoStream = streams.find((s) => s.Type === 'Video');
  const audioStream = streams.find((s) => s.Type === 'Audio' && s.IsDefault)
    ?? streams.find((s) => s.Type === 'Audio');

  return {
    playMethod,
    transcodeReasons: Array.from(reasons),
    container: source.Container,
    videoCodec: videoStream?.Codec,
    audioCodec: audioStream?.Codec,
  };
}

export function extractJellyfinSubtitleAssets(
  origin: string,
  itemId: string,
  mediaSourceId: string,
  streams: ReadonlyArray<JellyfinMediaStream>,
  selectedSubtitleIndex?: number,
): JellyfinSubtitleAssets {
  const subtitles = streams.filter((s) => s.Type === 'Subtitle');
  const preferred = selectedSubtitleIndex !== undefined
    ? subtitles.find((s) => s.Index === selectedSubtitleIndex)
    : subtitles.find((s) => s.IsDefault) ?? subtitles[0];

  const codec = String(preferred?.Codec || '').toLowerCase();
  const isAss = codec === 'ass' || codec === 'ssa';
  let assSubtitleUrl: string | null = null;

  if (preferred && isAss) {
    assSubtitleUrl = preferred.DeliveryUrl
      ? buildAbsoluteUrl(origin, preferred.DeliveryUrl)
      : `${origin}/Videos/${encodeURIComponent(itemId)}/${encodeURIComponent(mediaSourceId)}/Subtitles/${String(preferred.Index ?? 0)}/Stream.${codec}`;
  }

  const fontAttachmentUrls = streams
    .filter((s) => s.Type === 'Attachment' || FONT_EXT_RE.test(String(s.Path || s.DeliveryUrl || '')))
    .map((s) => (s.DeliveryUrl ? buildAbsoluteUrl(origin, s.DeliveryUrl) : null))
    .filter((u): u is string => Boolean(u));

  return { assSubtitleUrl, fontAttachmentUrls };
}

export async function fetchJellyfinSkipSegments(
  request: JsonHttpRequest,
  itemId: string,
): Promise<SkipSegment[]> {
  const encodedId = encodeURIComponent(itemId);

  try {
    const res = await request<RawMediaSegmentsResponse>('GET', `/MediaSegments/${encodedId}`);
    const items = Array.isArray(res.Items) ? res.Items : [];
    const normalized = items
      .filter((s) => typeof s.StartTicks === 'number' && typeof s.EndTicks === 'number' && s.EndTicks > s.StartTicks)
      .map((s) => ({
        label: normalizeSegmentLabel(s.Type),
        startSec: Math.round((s.StartTicks ?? 0) / TICKS_PER_SECOND),
        endSec: Math.round((s.EndTicks ?? 0) / TICKS_PER_SECOND),
      }));

    if (normalized.length > 0) return normalized;
  } catch {
    // Fall back to intro-skipper plugin endpoint when server lacks Jellyfin 10.10 MediaSegments
  }

  try {
    const legacy = await request<RawIntroSkipperResponse>('GET', `/Episode/${encodedId}/IntroTimestamps`);
    const fallback: SkipSegment[] = [];
    if (typeof legacy.IntroStart === 'number' && typeof legacy.IntroEnd === 'number' && legacy.IntroEnd > legacy.IntroStart) {
      fallback.push({ label: 'Skip Intro', startSec: Math.round(legacy.IntroStart), endSec: Math.round(legacy.IntroEnd) });
    }
    if (typeof legacy.CreditsStart === 'number' && typeof legacy.CreditsEnd === 'number' && legacy.CreditsEnd > legacy.CreditsStart) {
      fallback.push({ label: 'Skip Credits', startSec: Math.round(legacy.CreditsStart), endSec: Math.round(legacy.CreditsEnd) });
    }

    return fallback;
  } catch {
    return [];
  }
}
