import type { EventBus } from '../../core/types.ts';
import { parseBif } from '../../media/bifParser.ts';
import { createVideoElementDriver } from '../../media/driver/index.ts';
import type { ShakaModuleLike } from '../../media/shaka/index.ts';
import { parseSubtitles } from '../../media/subtitleParser.ts';
import type { DrmConfigInput, VideoElementLike } from '../../media/types.ts';
import type { DeviceContext } from '../../platform/types.ts';
import type { VideoPlayerHostLike } from './bindControlEvents.ts';
import type { PlayerDriverLike } from './playerViewSync.ts';

/** Stream URL, format, DRM, subtitle, and `.bif` trickplay options passed to `loadMedia()`. */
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
  }: LoadPlayerMediaOptions = {},
) {
  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;

  host._errorMessage = '';
  if (subtitlesText) {
    host._cues = parseSubtitles(subtitlesText);
  } else if (subtitlesUrl && typeof fetch === 'function') {
    const res = await fetch(subtitlesUrl).catch(() => null);
    host._cues = res?.ok ? parseSubtitles(await res.text()) : [];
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

  try {
    const result = await host._driver.loadStream({
      streamUrl,
      format,
      drm,
      autoplay,
    });

    host._qos = host._driver.getQos();
    const shakaLangs = result.adapter?.getAudioLanguages?.();
    if (Array.isArray(shakaLangs) && shakaLangs.length > 0) {
      host._state = { ...host._state, audioTracks: shakaLangs };
    }

    host.updateView();
    return result;
  } catch (err: unknown) {
    host._errorMessage = err instanceof Error ? err.message : String(err);
    host.updateView();
    return null;
  }
}
