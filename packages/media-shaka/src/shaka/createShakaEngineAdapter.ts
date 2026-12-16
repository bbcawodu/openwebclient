import type { EventBus } from '@openwebclient/core/types';
import type { VideoCapabilityProfile } from '@openwebclient/platform/types';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/media-core/types';
import {
  buildShakaConfig,
  resolveShakaModule,
  type ShakaModuleLike,
  type ShakaPlayerInstanceLike,
} from './buildShakaConfig.ts';

let polyfillsInstalled = false;

/** Dependency injection options for attaching a Shaka Player adapter to a video element. */
export interface CreateShakaAdapterOptions {
  videoElement?: VideoElementLike;
  streamUrl?: string;
  profile?: Partial<VideoCapabilityProfile>;
  drm?: DrmConfigInput | null;
  shakaModule?: ShakaModuleLike | null;
  eventBus?: EventBus | null;
}

export async function createShakaEngineAdapter({
  videoElement,
  streamUrl,
  profile = {},
  drm = null,
  shakaModule = null,
  eventBus = null,
}: CreateShakaAdapterOptions = {}): Promise<
  StreamAdapterLike & { engine: 'shaka'; player: ShakaPlayerInstanceLike; config: Record<string, unknown> }
> {
  if (!videoElement) throw new Error('createShakaEngineAdapter requires a videoElement.');
  if (!streamUrl) throw new Error('createShakaEngineAdapter requires a streamUrl.');

  const shaka = await resolveShakaModule(shakaModule);
  if (!shaka || typeof shaka.Player !== 'function') {
    throw new Error('Shaka Player library is not loaded in this environment.');
  }

  if (!polyfillsInstalled && typeof shaka.polyfill?.installAll === 'function') {
    shaka.polyfill.installAll();
    polyfillsInstalled = true;
  }

  if (typeof shaka.Player.isBrowserSupported === 'function' && !shaka.Player.isBrowserSupported()) {
    throw new Error('Shaka Player MSE is not supported in this browser.');
  }

  let player: ShakaPlayerInstanceLike;
  if (typeof shaka.Player.prototype?.attach === 'function') {
    player = new shaka.Player();
    await player.attach?.(videoElement);
  } else {
    player = new shaka.Player(videoElement);
  }

  const shakaConfig = buildShakaConfig(profile, drm);
  if (typeof player.configure === 'function') player.configure(shakaConfig);

  const onError = (ev: unknown): void => {
    const detail = ((ev as { detail?: Record<string, unknown> })?.detail ?? ev) as Record<string, unknown> | undefined;
    if (eventBus) {
      const payload = {
        code: detail?.['code'] ?? 'SHAKA_ERR',
        category: detail?.['category'] ?? 'playback',
        message: String(detail?.['message'] || `Shaka error ${String(detail?.['code'] ?? '')}`).trim(),
      };
      eventBus.emit('player:shaka-error', payload);
      eventBus.emit('playback:error', payload);
    }
  };

  const onAdaptation = (): void => {
    if (eventBus && typeof player.getVariantTracks === 'function') {
      const active = player.getVariantTracks().find((t) => t.active);
      if (active) {
        const payload = {
          height: active.height,
          bandwidth: active.bandwidth,
          videoCodec: active.videoCodec,
        };
        eventBus.emit('player:abr-switch', payload);
        eventBus.emit('playback:bitrate-changed', payload);
      }
    }
  };

  player.addEventListener?.('error', onError);
  player.addEventListener?.('adaptation', onAdaptation);
  await player.load(streamUrl);

  return Object.freeze({
    engine: 'shaka' as const,
    player,
    config: shakaConfig,
    getAudioLanguages: () =>
      typeof player.getAudioLanguages === 'function' ? player.getAudioLanguages() : [],
    selectAudioLanguage: (lang: string) => player.selectAudioLanguage?.(lang),
    getTextTracks: () =>
      typeof player.getTextTracks === 'function' ? player.getTextTracks() : [],
    selectTextTrack(lang: string) {
      if (!lang || lang === 'off') {
        player.setTextTrackVisibility?.(false);
        return;
      }
      player.setTextTrackVisibility?.(true);
      player.selectTextLanguage?.(lang);
    },
    getStats: () => (typeof player.getStats === 'function' ? player.getStats() : null),
    async destroy() {
      player.removeEventListener?.('error', onError);
      player.removeEventListener?.('adaptation', onAdaptation);
      if (typeof player.destroy === 'function') await player.destroy();
    },
  });
}
