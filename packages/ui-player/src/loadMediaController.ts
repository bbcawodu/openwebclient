import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { EventBus } from '@openwebclient/core/types';
import { parseBif } from '@openwebclient/media-core/bifParser';
import type { JassubConstructorLike } from '@openwebclient/media-core/jellyfin/lazyJassubLoader';
import { resolveNetworkStream, type ParsedNetworkStream } from '@openwebclient/media-core/network/index';
import type { DrmConfigInput, VideoElementLike } from '@openwebclient/media-core/types';
import { createVideoElementDriver } from '@openwebclient/media-shaka/driver/index';
import type { ShakaModuleLike } from '@openwebclient/media-shaka/shaka/index';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { VideoPlayerHostLike } from './constants.ts';
import { extractTextTrackLabels, type PlayerDriverLike } from './playerViewSync.ts';
import { readStoredGatewayUrl } from './sourceLauncherHelpers.ts';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from './subtitleLoader.ts';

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

function resolveOptionalNetworkSource(
  streamUrl: string,
  options: { streamGatewayUrl?: string | null; autoplay: boolean },
): ParsedNetworkStream | null {
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(streamUrl.trim())) return null;
  return resolveNetworkStream(streamUrl, { streamGatewayUrl: options.streamGatewayUrl, autoplay: options.autoplay });
}

export async function loadPlayerMedia(
  host: VideoPlayerHostLike,
  opts: LoadPlayerMediaOptions = {},
) {
  const {
    streamUrl,
    format = 'direct',
    drm = null,
    deviceContext = null,
    eventBus = null,
    shakaModule = null,
    skipSegments = [],
    autoSkipIntros,
    bifBuffer = null,
    autoplay = false,
    streamGatewayUrl = null,
  } = opts;

  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;

  host._errorMessage = '';
  host._liveStartPosSec = null;
  host._streamTextTracks = [];
  host._unbindTracks?.();
  host._unbindTracks = null;

  host._skipSegments = [...skipSegments];
  if (typeof autoSkipIntros === 'boolean') host._autoSkipIntros = autoSkipIntros;
  const effectiveGateway = streamGatewayUrl ?? host._streamGatewayUrl ?? (readStoredGatewayUrl() || null);

  let resolved: ParsedNetworkStream | null = null;
  try {
    resolved = resolveOptionalNetworkSource(streamUrl, { streamGatewayUrl: effectiveGateway, autoplay });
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

  await loadPlayerSubtitles(host, opts);

  if (bifBuffer) {
    try { host._bif = parseBif(bifBuffer); } catch { host._bif = null; }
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
    const syncDiscoveredTracks = (): void => {
      const shakaLangs = result.adapter?.getAudioLanguages?.();
      const textLabels = extractTextTrackLabels(result.adapter?.getTextTracks?.(), host._els?.video);
      host._streamTextTracks = textLabels;

      const nextAudio = Array.isArray(shakaLangs) && shakaLangs.length > 0 ? shakaLangs : host._state.audioTracks;
      const mergedSubs = Array.from(new Set([
        'off',
        ...textLabels,
        ...(host._cues.length > 0 ? ['en-US'] : []),
        ...(textLabels.length === 0 ? host._state.subtitleTracks : []),
      ]));

      host._state = { ...host._state, audioTracks: nextAudio, subtitleTracks: mergedSubs };
      if (host._state.subtitleTrack && host._state.subtitleTrack !== 'off') {
        host._driver?.selectTextTrack(host._state.subtitleTrack);
      }
    };

    syncDiscoveredTracks();
    const unbindBus = eventBus?.on('player:tracks-changed', () => {
      syncDiscoveredTracks();
      host.updateView();
    }) ?? null;

    const unbindNative = bindNativeTextTrackListeners(host, () => {
      syncDiscoveredTracks();
      host.updateView();
    });

    host._unbindTracks = () => {
      unbindBus?.();
      unbindNative();
    };

    host.updateView();
    return resolved ? { ...result, resolved } : result;
  } catch (err: unknown) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }
}
