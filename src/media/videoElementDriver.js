import { createShakaEngineAdapter } from './shakaEngineAdapter.js';

/**
 * Real HTML5 `<video>` driver with Google Shaka Player as the unified default
 * MSE/DRM engine (DASH + HLS), optional `dashFactory` / `hlsFactory` overrides,
 * Smart TV MSE gap-jump / stall recovery (using `DeviceContext.playbackProfile`),
 * and live QoS telemetry metrics (`startupTimeMs`, `rebufferCount`, `gapJumpCount`).
 */

export function findBufferedGapJumpTarget(buffered, currentTime, gapJumpToleranceSec = 0.8) {
  if (!buffered || typeof buffered.length !== 'number' || buffered.length === 0) {
    return null;
  }

  // If currentTime is comfortably inside an existing buffered range, no jump needed
  for (let i = 0; i < buffered.length; i += 1) {
    const start = buffered.start(i);
    const end = buffered.end(i);
    if (currentTime >= start && currentTime < end - 0.05) {
      return null;
    }
  }

  // Otherwise look for the nearest upcoming buffered range within gapJumpToleranceSec
  let candidate = null;
  for (let i = 0; i < buffered.length; i += 1) {
    const start = buffered.start(i);
    const gap = start - currentTime;
    if (gap > 0 && gap <= gapJumpToleranceSec) {
      if (candidate === null || start < candidate) {
        candidate = start;
      }
    }
  }
  return candidate !== null ? Number((candidate + 0.02).toFixed(3)) : null;
}

export function createVideoElementDriver({
  videoElement,
  deviceContext = null,
  eventBus = null,
  shakaModule = null,
  shakaFactory = null,
  dashFactory = null,
  hlsFactory = null,
  useShakaByDefault = true,
} = {}) {
  if (!videoElement) {
    throw new Error('createVideoElementDriver requires a videoElement.');
  }

  const profile = deviceContext?.playbackProfile || {
    maxBitrateKbps: 12000,
    bufferGoalSec: 20,
    gapJumpToleranceSec: 0.8,
    lowMemoryMode: false,
  };

  let externalAdapter = null;
  let loadStartedAt = 0;
  let rebufferStartedAt = 0;

  const qos = {
    startupTimeMs: null,
    rebufferCount: 0,
    rebufferDurationMs: 0,
    gapJumpCount: 0,
    activeEngine: 'native-html5',
  };

  function checkAndRecoverGap() {
    const target = findBufferedGapJumpTarget(
      videoElement.buffered,
      videoElement.currentTime || 0,
      profile.gapJumpToleranceSec,
    );
    if (target !== null) {
      const from = videoElement.currentTime || 0;
      videoElement.currentTime = target;
      qos.gapJumpCount += 1;
      if (eventBus) {
        eventBus.emit('player:gap-jumped', { from, to: target, gapJumpCount: qos.gapJumpCount });
      }
      return target;
    }
    return null;
  }

  const onPlaying = () => {
    const now = Date.now();
    if (qos.startupTimeMs === null && loadStartedAt > 0) {
      qos.startupTimeMs = now - loadStartedAt;
    }
    if (rebufferStartedAt > 0) {
      qos.rebufferDurationMs += now - rebufferStartedAt;
      rebufferStartedAt = 0;
    }
    if (eventBus) eventBus.emit('video:playing', { qos: { ...qos } });
  };

  const onWaiting = () => {
    const jumped = checkAndRecoverGap();
    if (jumped === null) {
      qos.rebufferCount += 1;
      rebufferStartedAt = Date.now();
      if (eventBus) eventBus.emit('video:waiting', { qos: { ...qos } });
    }
  };

  const onTimeUpdate = () => {
    if (eventBus) {
      eventBus.emit('video:timeupdate', {
        currentTime: videoElement.currentTime || 0,
        duration: Number.isFinite(videoElement.duration) ? videoElement.duration : 0,
      });
    }
  };

  videoElement.addEventListener?.('playing', onPlaying);
  videoElement.addEventListener?.('waiting', onWaiting);
  videoElement.addEventListener?.('timeupdate', onTimeUpdate);

  async function loadStream({
    streamUrl,
    format = 'direct',
    drm = null,
    autoplay = true,
  } = {}) {
    loadStartedAt = Date.now();
    qos.startupTimeMs = null;
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      await externalAdapter.destroy();
      externalAdapter = null;
    }

    const isAdaptive =
      format === 'dash' ||
      format === 'hls' ||
      /\.mpd(?:$|\?)/i.test(streamUrl || '') ||
      /\.m3u8(?:$|\?)/i.test(streamUrl || '');

    if (format === 'dash' && typeof dashFactory === 'function') {
      qos.activeEngine = 'dash';
      externalAdapter = await dashFactory({ videoElement, streamUrl, profile, drm });
    } else if (format === 'hls' && typeof hlsFactory === 'function') {
      qos.activeEngine = 'hls';
      externalAdapter = await hlsFactory({ videoElement, streamUrl, profile, drm });
    } else if (isAdaptive && (typeof shakaFactory === 'function' || useShakaByDefault)) {
      try {
        externalAdapter =
          typeof shakaFactory === 'function'
            ? await shakaFactory({ videoElement, streamUrl, profile, drm, eventBus })
            : await createShakaEngineAdapter({
                videoElement,
                streamUrl,
                profile,
                drm,
                shakaModule,
                eventBus,
              });
        qos.activeEngine = 'shaka';
      } catch {
        // Graceful fallback to native HTML5 `<video>` (e.g. Safari native HLS or environments without MSE)
        qos.activeEngine = 'native-html5';
        videoElement.src = streamUrl;
        videoElement.load?.();
      }
    } else {
      qos.activeEngine = 'native-html5';
      videoElement.src = streamUrl;
      videoElement.load?.();
    }

    if (autoplay && typeof videoElement.play === 'function') {
      await videoElement.play().catch(() => undefined);
    }
    return { activeEngine: qos.activeEngine, streamUrl, adapter: externalAdapter };
  }

  function selectAudioTrack(lang) {
    externalAdapter?.selectAudioLanguage?.(lang);
  }

  function selectTextTrack(lang) {
    externalAdapter?.selectTextTrack?.(lang);
  }

  function getActiveAdapter() {
    return externalAdapter;
  }

  function setRate(rate) {
    videoElement.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1));
    return videoElement.playbackRate;
  }

  function seekTo(sec) {
    videoElement.currentTime = Math.max(0, Number(sec) || 0);
    return videoElement.currentTime;
  }

  async function requestPictureInPicture() {
    if (typeof videoElement.requestPictureInPicture === 'function') {
      await videoElement.requestPictureInPicture();
      return true;
    }
    return false;
  }

  function destroy() {
    videoElement.removeEventListener?.('playing', onPlaying);
    videoElement.removeEventListener?.('waiting', onWaiting);
    videoElement.removeEventListener?.('timeupdate', onTimeUpdate);
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      externalAdapter.destroy();
      externalAdapter = null;
    }
  }

  return Object.freeze({
    loadStream,
    checkAndRecoverGap,
    setRate,
    seekTo,
    selectAudioTrack,
    selectTextTrack,
    getActiveAdapter,
    requestPictureInPicture,
    getQos: () => ({ ...qos }),
    destroy,
  });
}
