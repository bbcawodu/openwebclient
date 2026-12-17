import type { EventBus } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { ShakaModuleLike } from '../shaka/index.ts';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/media-core/types';
import { findBufferedGapJumpTarget } from './gapRecovery.ts';
import { createQosTracker } from './qosTracker.ts';
import { attachStreamToVideo, type EngineFactoryFn } from './streamLoader.ts';

/** Dependency injection options configuring the HTML5/adaptive video element driver. */
export interface CreateVideoElementDriverOptions {
  videoElement?: VideoElementLike;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  shakaFactory?: EngineFactoryFn | null;
  dashFactory?: EngineFactoryFn | null;
  hlsFactory?: EngineFactoryFn | null;
  useShakaByDefault?: boolean;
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
}: CreateVideoElementDriverOptions = {}) {
  if (!videoElement) {
    throw new Error('createVideoElementDriver requires a videoElement.');
  }
  const video = videoElement;

  const profile = deviceContext?.playbackProfile || {
    maxBitrateKbps: 12000,
    bufferGoalSec: 20,
    gapJumpToleranceSec: 0.8,
    lowMemoryMode: false,
  };

  const qosTracker = createQosTracker({ eventBus });
  let externalAdapter: StreamAdapterLike | null = null;

  function checkAndRecoverGap(): number | null {
    const target = findBufferedGapJumpTarget(
      video.buffered,
      video.currentTime || 0,
      profile.gapJumpToleranceSec,
    );
    if (target === null) return null;
    const from = video.currentTime || 0;
    video.currentTime = target;
    qosTracker.recordGapJump(from, target);
    return target;
  }

  const onPlaying = (): void => qosTracker.recordPlaying();
  const onWaiting = (): void => {
    if (checkAndRecoverGap() === null) qosTracker.recordWaiting();
  };
  const onTimeUpdate = (): void => {
    if (eventBus) {
      eventBus.emit('video:timeupdate', {
        currentTime: video.currentTime || 0,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
      });
    }
  };

  video.addEventListener?.('playing', onPlaying);
  video.addEventListener?.('waiting', onWaiting);
  video.addEventListener?.('timeupdate', onTimeUpdate);

  async function loadStream({
    streamUrl = '',
    format = 'direct',
    drm = null,
    autoplay = true,
  }: { streamUrl?: string; format?: string; drm?: DrmConfigInput | null; autoplay?: boolean } = {}) {
    qosTracker.markLoadStart();
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      await externalAdapter.destroy();
      externalAdapter = null;
    }

    const attached = await attachStreamToVideo({
      videoElement: video,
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

    if (autoplay && typeof video.play === 'function') {
      await video.play().catch(() => undefined);
    }
    return { activeEngine: attached.activeEngine, streamUrl, adapter: externalAdapter };
  }

  function destroy(): void {
    video.removeEventListener?.('playing', onPlaying);
    video.removeEventListener?.('waiting', onWaiting);
    video.removeEventListener?.('timeupdate', onTimeUpdate);

    try {
      video.pause?.();
    } catch {
      // Ignore synthetic mock video pause errors
    }

    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      void externalAdapter.destroy();
      externalAdapter = null;
    }

    try {
      if ('src' in video) video.src = '';
      (video as { removeAttribute?(name: string): void }).removeAttribute?.('src');
      (video as { load?(): void }).load?.();
    } catch {
      // Ignore synthetic mock video reset errors
    }
  }

  return Object.freeze({
    loadStream,
    checkAndRecoverGap,
    setRate: (rate: number) => {
      video.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1));
      return video.playbackRate;
    },
    seekTo: (sec: number) => {
      video.currentTime = Math.max(0, Number(sec) || 0);
      return video.currentTime;
    },
    selectAudioTrack: (lang: string) => externalAdapter?.selectAudioLanguage?.(lang),
    selectTextTrack: (lang: string) => {
      if (externalAdapter?.selectTextTrack) {
        externalAdapter.selectTextTrack(lang);
        return;
      }

      const raw = (video as { textTracks?: ArrayLike<{ kind?: string; language?: string; label?: string; mode: string }> }).textTracks;
      const list = Array.from(raw ?? []).filter((t) => !t.kind || t.kind === 'subtitles' || t.kind === 'captions');
      if (!list.length) return;

      const norm = (lang || '').toLowerCase();
      const target = !norm || norm === 'off' ? null
        : list.find((t) => String(t.language || '').toLowerCase() === norm || String(t.label || '').toLowerCase() === norm) ??
          list.find((t) => String(t.language || '').toLowerCase().split('-')[0] === norm.split('-')[0]) ?? list[0];

      for (const t of list) t.mode = t === target ? 'showing' : 'disabled';
    },
    getActiveAdapter: () => externalAdapter,
    async requestPictureInPicture(): Promise<boolean> {
      if (typeof video.requestPictureInPicture === 'function') {
        await video.requestPictureInPicture();
        return true;
      }
      return false;
    },
    getQos: qosTracker.snapshot,
    destroy,
  });
}
