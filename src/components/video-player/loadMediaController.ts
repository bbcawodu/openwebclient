import { fetchTextWithTimeout } from '../../backend/httpErrors.ts';
import type { EventBus } from '../../core/types.ts';
import { parseBif } from '../../media/bifParser.ts';
import { createVideoElementDriver } from '../../media/driver/index.ts';
import {
  createYouTubeEmbedAdapter,
  resolveNetworkStream,
  type IframeElementLike,
  type ParsedNetworkStream,
} from '../../media/network/index.ts';
import type { ShakaModuleLike } from '../../media/shaka/index.ts';
import { parseSubtitles } from '../../media/subtitleParser.ts';
import type { DrmConfigInput, VideoElementLike } from '../../media/types.ts';
import type { DeviceContext } from '../../platform/types.ts';
import type { VideoPlayerHostLike } from './bindControlEvents.ts';
import type { PlayerDriverLike } from './playerViewSync.ts';

/** Stream URL, format, DRM, subtitle, gateway, and `.bif` trickplay options passed to `loadMedia()`. */
export interface LoadPlayerMediaOptions {
  streamUrl?: string;
  format?: string;
  drm?: DrmConfigInput | null;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  bifBuffer?: Uint8Array | ArrayBuffer | ArrayBufferView | null;
  autoplay?: boolean;
  streamGatewayUrl?: string | null;
}

function teardownEmbed(host: VideoPlayerHostLike): void {
  if (host._embedAdapter) {
    host._embedAdapter.destroy?.();
    host._embedAdapter = null;
  }

  if (host._els?.video?.style) {
    host._els.video.style.display = 'block';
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
    bifBuffer = null,
    autoplay = false,
    streamGatewayUrl = null,
  }: LoadPlayerMediaOptions = {},
) {
  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;

  host._errorMessage = '';

  let resolved: ParsedNetworkStream | null = null;
  try {
    resolved = resolveOptionalNetworkSource(streamUrl, { streamGatewayUrl, autoplay });
  } catch (err: unknown) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }

  if (resolved?.requiresGateway) {
    teardownEmbed(host);
    host._errorMessage = resolved.gatewayGuidance || 'Stream requires an HTTP remux gateway.';
    host.updateView();
    return null;
  }

  if (resolved?.strategy === 'youtube-embed' && resolved.youtube && host._els.embedFrame) {
    host._driver?.destroy();
    host._driver = null;
    host._els.video.pause?.();
    if (host._els.video.style) host._els.video.style.display = 'none';

    const embedAdapter = createYouTubeEmbedAdapter(
      host._els.embedFrame as unknown as IframeElementLike,
      resolved.youtube,
    );
    host._embedAdapter = embedAdapter;

    host._state = {
      ...host._state,
      status: autoplay ? 'playing' : 'paused',
      isLive: resolved.isLive,
      playMethod: 'YouTubeEmbed',
    };
    host.updateView();

    return {
      activeEngine: 'youtube-embed',
      streamUrl: resolved.playableUrl ?? streamUrl,
      adapter: embedAdapter,
      resolved,
    };
  }

  teardownEmbed(host);

  if (subtitlesText) {
    host._cues = parseSubtitles(subtitlesText);
  } else if (subtitlesUrl) {
    const rawSubtitles = await fetchTextWithTimeout(subtitlesUrl, { timeoutMs: 8000 });
    host._cues = rawSubtitles ? parseSubtitles(rawSubtitles) : [];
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
