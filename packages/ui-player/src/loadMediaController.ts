import { fetchTextWithTimeout } from '@openwebclient/backend-contract/httpErrors';
import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { EventBus } from '@openwebclient/core/types';
import { parseBif } from '@openwebclient/media-core/bifParser';
import {
  createLazyJassubBridge,
  type JassubConstructorLike,
} from '@openwebclient/media-core/jellyfin/lazyJassubLoader';
import {
  resolveNetworkStream,
  type ParsedNetworkStream,
} from '@openwebclient/media-core/network/index';
import { parseSubtitles } from '@openwebclient/media-core/subtitleParser';
import type { DrmConfigInput, VideoElementLike } from '@openwebclient/media-core/types';
import { createVideoElementDriver } from '@openwebclient/media-shaka/driver/index';
import type { ShakaModuleLike } from '@openwebclient/media-shaka/shaka/index';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { VideoPlayerHostLike } from './bindControlEvents.ts';
import type { PlayerDriverLike } from './playerViewSync.ts';

/** Stream URL, format, DRM, subtitle, ASS/JASSUB, MediaSegments, and `.bif` options passed to `loadMedia()`. */
export interface LoadPlayerMediaOptions {
  streamUrl?: string;
  format?: string;
  drm?: DrmConfigInput | null;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: ReadonlyArray<string>;
  jassubLoader?: () => Promise<JassubConstructorLike | null>;
  skipSegments?: ReadonlyArray<SkipSegment>;
  autoSkipIntros?: boolean;
  bifBuffer?: Uint8Array | ArrayBuffer | ArrayBufferView | null;
  autoplay?: boolean;
  streamGatewayUrl?: string | null;
}

const STREAM_GATEWAY_STORAGE_KEY = 'openclient.streamGatewayUrl';

function readStoredGatewayUrl(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(STREAM_GATEWAY_STORAGE_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

function resolveOptionalNetworkSource(
  streamUrl: string,
  options: { streamGatewayUrl?: string | null; autoplay: boolean },
): ParsedNetworkStream | null {
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(streamUrl.trim())) return null;

  return resolveNetworkStream(streamUrl, {
    streamGatewayUrl: options.streamGatewayUrl,
    autoplay: options.autoplay,
  });
}

async function hydrateAssSubtitles(
  host: VideoPlayerHostLike,
  assSubtitleUrl: string,
  fontAttachmentUrls: ReadonlyArray<string>,
  jassubLoader?: () => Promise<JassubConstructorLike | null>,
): Promise<void> {
  const rawAss = await fetchTextWithTimeout(assSubtitleUrl, { timeoutMs: 8000 });
  if (!rawAss) return;

  host._cues = parseSubtitles(rawAss);
  host._assBridge?.destroy();
  const bridge = await createLazyJassubBridge({
    video: host._els?.video ?? null,
    fonts: fontAttachmentUrls,
    loadConstructor: jassubLoader,
  });
  bridge.loadAssTrack(rawAss);
  host._assBridge = bridge;
}

export async function loadPlayerMedia(
  host: VideoPlayerHostLike,
  {
    streamUrl,
    format = 'direct',
    drm = null,
    deviceContext = null,
    eventBus = null,
    shakaModule = null,
    subtitlesText = null,
    subtitlesUrl = null,
    assSubtitleUrl = null,
    fontAttachmentUrls = [],
    jassubLoader,
    skipSegments = [],
    autoSkipIntros,
    bifBuffer = null,
    autoplay = false,
    streamGatewayUrl = null,
  }: LoadPlayerMediaOptions = {},
) {
  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;

  host._errorMessage = '';
  host._skipSegments = [...skipSegments];
  if (typeof autoSkipIntros === 'boolean') host._autoSkipIntros = autoSkipIntros;
  const effectiveGateway = streamGatewayUrl ?? host._streamGatewayUrl ?? readStoredGatewayUrl();

  let resolved: ParsedNetworkStream | null = null;
  try {
    resolved = resolveOptionalNetworkSource(streamUrl, {
      streamGatewayUrl: effectiveGateway,
      autoplay,
    });
  } catch (err: unknown) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }

  if (resolved?.requiresGateway) {
    host._errorMessage = resolved.gatewayGuidance || 'Stream requires an HTTP remux gateway.';
    host.updateView();
    return null;
  }

  if (assSubtitleUrl) {
    await hydrateAssSubtitles(host, assSubtitleUrl, fontAttachmentUrls, jassubLoader);
  } else if (subtitlesText) {
    host._cues = parseSubtitles(subtitlesText);
  } else if (subtitlesUrl) {
    const rawSubtitles = await fetchTextWithTimeout(subtitlesUrl, { timeoutMs: 8000 });
    host._cues = rawSubtitles ? parseSubtitles(rawSubtitles) : [];
  } else {
    host._cues = [];
  }

  if (bifBuffer) {
    try {
      host._bif = parseBif(bifBuffer);
    } catch {
      host._bif = null;
    }
  }

  if (!host._driver) {
    host._driver = createVideoElementDriver({
      videoElement: host._els.video as unknown as VideoElementLike,
      deviceContext,
      eventBus,
      shakaModule,
    }) as unknown as PlayerDriverLike;
  }

  const effectiveUrl = resolved?.playableUrl ?? streamUrl;
  const effectiveFormat = format !== 'direct' ? format : (resolved?.format ?? format);

  try {
    const result = await host._driver.loadStream({
      streamUrl: effectiveUrl,
      format: effectiveFormat,
      drm,
      autoplay,
    });

    host._qos = host._driver.getQos();
    const shakaLangs = result.adapter?.getAudioLanguages?.();
    if (Array.isArray(shakaLangs) && shakaLangs.length > 0) {
      host._state = { ...host._state, audioTracks: shakaLangs };
    }

    host.updateView();

    return resolved ? { ...result, resolved } : result;
  } catch (err: unknown) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }
}
