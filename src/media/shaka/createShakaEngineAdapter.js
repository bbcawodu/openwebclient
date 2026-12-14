import { buildShakaConfig, resolveShakaModule } from './buildShakaConfig.js';

let polyfillsInstalled = false;

export async function createShakaEngineAdapter({
  videoElement,
  streamUrl,
  profile = {},
  drm = null,
  shakaModule = null,
  eventBus = null,
} = {}) {
  if (!videoElement) {
    throw new Error('createShakaEngineAdapter requires a videoElement.');
  }
  if (!streamUrl) {
    throw new Error('createShakaEngineAdapter requires a streamUrl.');
  }

  const shaka = await resolveShakaModule(shakaModule);
  if (!shaka || typeof shaka.Player !== 'function') {
    throw new Error('Shaka Player library is not loaded in this environment.');
  }

  if (!polyfillsInstalled && typeof shaka.polyfill?.installAll === 'function') {
    shaka.polyfill.installAll();
    polyfillsInstalled = true;
  }

  if (
    typeof shaka.Player.isBrowserSupported === 'function' &&
    !shaka.Player.isBrowserSupported()
  ) {
    throw new Error('Shaka Player MSE is not supported in this browser.');
  }

  let player;
  if (typeof shaka.Player.prototype?.attach === 'function') {
    player = new shaka.Player();
    await player.attach(videoElement);
  } else {
    player = new shaka.Player(videoElement);
  }

  const shakaConfig = buildShakaConfig(profile, drm);
  if (typeof player.configure === 'function') {
    player.configure(shakaConfig);
  }

  const onError = (ev) => {
    const detail = ev?.detail || ev;
    if (eventBus) {
      const payload = {
        code: detail?.code ?? 'SHAKA_ERR',
        category: detail?.category ?? 'playback',
        message: detail?.message || `Shaka error ${detail?.code ?? ''}`.trim(),
      };
      eventBus.emit('player:shaka-error', payload);
      eventBus.emit('playback:error', payload);
    }
  };

  const onAdaptation = () => {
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
    engine: 'shaka',
    player,
    config: shakaConfig,
    getAudioLanguages: () =>
      typeof player.getAudioLanguages === 'function'
        ? player.getAudioLanguages()
        : [],
    selectAudioLanguage: (lang) => player.selectAudioLanguage?.(lang),
    getTextTracks: () =>
      typeof player.getTextTracks === 'function' ? player.getTextTracks() : [],
    selectTextTrack(lang) {
      if (!lang || lang === 'off') {
        player.setTextTrackVisibility?.(false);
        return;
      }
      player.setTextTrackVisibility?.(true);
      player.selectTextLanguage?.(lang);
    },
    getStats: () =>
      typeof player.getStats === 'function' ? player.getStats() : null,
    async destroy() {
      player.removeEventListener?.('error', onError);
      player.removeEventListener?.('adaptation', onAdaptation);
      if (typeof player.destroy === 'function') {
        await player.destroy();
      }
    },
  });
}
