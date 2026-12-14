import { findBufferedGapJumpTarget } from './gapRecovery.js';
import { createQosTracker } from './qosTracker.js';
import { attachStreamToVideo } from './streamLoader.js';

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

  const qosTracker = createQosTracker({ eventBus });
  let externalAdapter = null;

  function checkAndRecoverGap() {
    const target = findBufferedGapJumpTarget(
      videoElement.buffered,
      videoElement.currentTime || 0,
      profile.gapJumpToleranceSec,
    );
    if (target === null) return null;

    const from = videoElement.currentTime || 0;
    videoElement.currentTime = target;
    qosTracker.recordGapJump(from, target);
    return target;
  }

  function onPlaying() {
    qosTracker.recordPlaying();
  }

  function onWaiting() {
    if (checkAndRecoverGap() === null) {
      qosTracker.recordWaiting();
    }
  }

  function onTimeUpdate() {
    if (eventBus) {
      eventBus.emit('video:timeupdate', {
        currentTime: videoElement.currentTime || 0,
        duration: Number.isFinite(videoElement.duration)
          ? videoElement.duration
          : 0,
      });
    }
  }

  videoElement.addEventListener?.('playing', onPlaying);
  videoElement.addEventListener?.('waiting', onWaiting);
  videoElement.addEventListener?.('timeupdate', onTimeUpdate);

  async function loadStream({
    streamUrl,
    format = 'direct',
    drm = null,
    autoplay = true,
  } = {}) {
    qosTracker.markLoadStart();
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      await externalAdapter.destroy();
      externalAdapter = null;
    }

    const attached = await attachStreamToVideo({
      videoElement,
      streamUrl,
      format,
      drm,
      profile,
      eventBus,
      shakaModule,
      shakaFactory,
      dashFactory,
      hlsFactory,
      useShakaByDefault,
    });
    qosTracker.setActiveEngine(attached.activeEngine);
    externalAdapter = attached.adapter;

    if (autoplay && typeof videoElement.play === 'function') {
      await videoElement.play().catch(() => undefined);
    }
    return {
      activeEngine: attached.activeEngine,
      streamUrl,
      adapter: externalAdapter,
    };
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
    setRate: (rate) => {
      videoElement.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1));
      return videoElement.playbackRate;
    },
    seekTo: (sec) => {
      videoElement.currentTime = Math.max(0, Number(sec) || 0);
      return videoElement.currentTime;
    },
    selectAudioTrack: (lang) => externalAdapter?.selectAudioLanguage?.(lang),
    selectTextTrack: (lang) => externalAdapter?.selectTextTrack?.(lang),
    getActiveAdapter: () => externalAdapter,
    async requestPictureInPicture() {
      if (typeof videoElement.requestPictureInPicture === 'function') {
        await videoElement.requestPictureInPicture();
        return true;
      }
      return false;
    },
    getQos: qosTracker.snapshot,
    destroy,
  });
}
