import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from './bindControlEvents.ts';

export function bindVideoEvents({
  host,
  video,
}: {
  host: VideoPlayerHostLike;
  video: HTMLVideoElement;
}): () => void {
  const skippedSegmentKeys = new Set<string>();
  let lastItemId = host._state.item?.id ?? null;

  function onTimeUpdate(): void {
    const currentItemId = host._state.item?.id ?? null;
    if (currentItemId !== lastItemId) {
      skippedSegmentKeys.clear();
      lastItemId = currentItemId;
    }

    const pos = video.currentTime || 0;
    if (host._state.isLive && pos > 0 && (host._liveStartPosSec === null || host._liveStartPosSec === undefined)) {
      host._liveStartPosSec = pos;
    }
    const dur =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : host._state.durationSec;

    const segments = host._skipSegments ?? [];
    const activeSeg = segments.find((s) => pos >= s.startSec && pos < s.endSec) ?? null;
    const segKey = activeSeg ? `${activeSeg.label}:${activeSeg.startSec}:${activeSeg.endSec}` : '';

    if (
      activeSeg &&
      host._autoSkipIntros &&
      activeSeg.label.toLowerCase().includes('intro') &&
      !skippedSegmentKeys.has(segKey)
    ) {
      skippedSegmentKeys.add(segKey);
      video.currentTime = activeSeg.endSec;
      host._state = { ...host._state, positionSec: activeSeg.endSec, durationSec: dur, activeSkipSegment: null };

      host.updateTimeline();
      host.updateStatusAndButtons();
      emitComponentEvent(host, 'sbc-auto-skip', { segment: activeSeg });
      return;
    }

    const prevSeg = host._state.activeSkipSegment;
    host._state = { ...host._state, positionSec: pos, durationSec: dur, activeSkipSegment: activeSeg };
    host.updateTimeline();
    host.updateCaption();
    if (prevSeg?.label !== activeSeg?.label || prevSeg?.startSec !== activeSeg?.startSec) {
      host.updateStatusAndButtons();
    }

    emitComponentEvent(host, 'sbc-player-timeupdate', {
      positionSec: pos,
      durationSec: dur,
    });
  }

  function onLoadedMetadata(): void {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      host._state = { ...host._state, durationSec: video.duration };
      host.updateTimeline();
    }
  }

  function onPlay(): void {
    host._state = { ...host._state, status: 'playing' };
    host._qos = host._driver?.getQos?.() || host._qos;
    host.updateStatusAndButtons();
    host.updateQos();
  }

  function onPause(): void {
    if (host._state.status !== 'ad-break') {
      host._state = { ...host._state, status: 'paused' };
      host.updateStatusAndButtons();
    }
  }

  function onEnded(): void {
    host._state = { ...host._state, status: 'ended' };
    host.updateStatusAndButtons();

    if (host._state.isLive) {
      emitComponentEvent(host, 'sbc-live-ended', {
        itemId: host._state.item?.id ?? null,
      });
    }
    emitComponentEvent(host, 'sbc-player-ended', {
      positionSec: host._state.positionSec,
      durationSec: host._state.durationSec,
      isLive: host._state.isLive,
    });
  }

  function onWaitingOrStalled(): void {
    if (host._state.status !== 'ad-break' && host._state.status !== 'ended') {
      host._state = { ...host._state, status: 'buffering' };
      host.updateStatusAndButtons();
    }
  }

  function onError(): void {
    host._errorMessage =
      video.error?.message ||
      `Media decode error (code ${video.error?.code ?? 'unknown'})`;
    host.updateBanners();
  }

  video.addEventListener('timeupdate', onTimeUpdate);
  video.addEventListener('loadedmetadata', onLoadedMetadata);
  video.addEventListener('play', onPlay);
  video.addEventListener('playing', onPlay);
  video.addEventListener('pause', onPause);

  video.addEventListener('waiting', onWaitingOrStalled);
  video.addEventListener('stalled', onWaitingOrStalled);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);

  return function unbindVideoEvents(): void {
    video.removeEventListener('timeupdate', onTimeUpdate);
    video.removeEventListener('loadedmetadata', onLoadedMetadata);
    video.removeEventListener('play', onPlay);
    video.removeEventListener('playing', onPlay);
    video.removeEventListener('pause', onPause);

    video.removeEventListener('waiting', onWaitingOrStalled);
    video.removeEventListener('stalled', onWaitingOrStalled);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
  };
}
