/**
 * Unified Google Shaka Player MSE/EME Engine Adapter (`shaka-player`).
 * Handles BOTH MPEG-DASH (`.mpd`) and HLS (`.m3u8`) + Widevine/PlayReady/FairPlay DRM
 * tuned automatically to `DeviceContext.playbackProfile` (Smart TV low-memory buffer
 * eviction, ABR bitrate caps, and MSE gap-jump tolerances).
 */

let polyfillsInstalled = false;

export function buildShakaConfig(profile = {}, drm = null) {
  const maxBitrateKbps = profile?.maxBitrateKbps || 12000;
  const bufferGoalSec = profile?.bufferGoalSec || 20;
  const gapTolSec = profile?.gapJumpToleranceSec ?? 0.5;
  const lowMemory = Boolean(profile?.lowMemoryMode);

  const config = {
    abr: {
      enabled: true,
      restrictions: {
        maxBandwidth: maxBitrateKbps * 1000,
      },
    },
    streaming: {
      bufferingGoal: bufferGoalSec,
      rebufferingGoal: lowMemory ? 2 : 3,
      bufferBehind: lowMemory ? 12 : 30,
      jumpLargeGaps: true,
      gapDetectionThreshold: gapTolSec,
      retryParameters: {
        maxAttempts: lowMemory ? 4 : 3,
        baseDelay: 500,
        backoffFactor: 2,
      },
    },
  };

  if (drm && typeof drm === 'object') {
    const servers = {};
    if (drm.widevineUrl) servers['com.widevine.alpha'] = drm.widevineUrl;
    if (drm.playreadyUrl) servers['com.microsoft.playready'] = drm.playreadyUrl;
    if (drm.fairplayUrl) servers['com.apple.fps.1_0'] = drm.fairplayUrl;
    if (drm.servers && typeof drm.servers === 'object') {
      Object.assign(servers, drm.servers);
    }
    if (Object.keys(servers).length > 0) {
      config.drm = { servers };
    }
  }

  return config;
}

export async function resolveShakaModule(explicitModule = null) {
  if (explicitModule) return explicitModule;
  if (typeof globalThis !== 'undefined' && globalThis.shaka?.Player) {
    return globalThis.shaka;
  }
  try {
    const imported = await import('shaka-player');
    const mod = imported?.default ?? imported;
    if (mod?.Player) return mod;
  } catch {
    // Not available via bare specifier; caller falls back cleanly.
  }
  return null;
}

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

  if (typeof shaka.Player.isBrowserSupported === 'function' && !shaka.Player.isBrowserSupported()) {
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
      eventBus.emit('player:shaka-error', {
        code: detail?.code ?? 'SHAKA_ERR',
        category: detail?.category ?? 'playback',
        message: detail?.message || `Shaka error ${detail?.code ?? ''}`.trim(),
      });
    }
  };

  const onAdaptation = () => {
    if (eventBus && typeof player.getVariantTracks === 'function') {
      const active = player.getVariantTracks().find((t) => t.active);
      if (active) {
        eventBus.emit('player:abr-switch', {
          height: active.height,
          bandwidth: active.bandwidth,
          videoCodec: active.videoCodec,
        });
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
    getAudioLanguages() {
      return typeof player.getAudioLanguages === 'function'
        ? player.getAudioLanguages()
        : [];
    },
    selectAudioLanguage(lang) {
      if (typeof player.selectAudioLanguage === 'function') {
        player.selectAudioLanguage(lang);
      }
    },
    getTextTracks() {
      return typeof player.getTextTracks === 'function' ? player.getTextTracks() : [];
    },
    selectTextTrack(lang) {
      if (!lang || lang === 'off') {
        player.setTextTrackVisibility?.(false);
        return;
      }
      player.setTextTrackVisibility?.(true);
      player.selectTextLanguage?.(lang);
    },
    getStats() {
      return typeof player.getStats === 'function' ? player.getStats() : null;
    },
    async destroy() {
      player.removeEventListener?.('error', onError);
      player.removeEventListener?.('adaptation', onAdaptation);
      if (typeof player.destroy === 'function') {
        await player.destroy();
      }
    },
  });
}
