import { emitComponentEvent } from '../domUtils.js';

export function bindVideoEvents({ host, video }) {
  function onTimeUpdate() {
    const pos = video.currentTime || 0;
    const dur =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : host._state.durationSec;
    host._state = { ...host._state, positionSec: pos, durationSec: dur };
    host.updateTimeline();
    host.updateCaption();
    emitComponentEvent(host, 'sbc-player-timeupdate', {
      positionSec: pos,
      durationSec: dur,
    });
  }

  function onLoadedMetadata() {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      host._state = { ...host._state, durationSec: video.duration };
      host.updateTimeline();
    }
  }

  function onPlay() {
    host._state = { ...host._state, status: 'playing' };
    host._qos = host._driver?.getQos?.() || host._qos;
    host.updateStatusAndButtons();
    host.updateQos();
  }

  function onPause() {
    if (host._state.status !== 'ad-break') {
      host._state = { ...host._state, status: 'paused' };
      host.updateStatusAndButtons();
    }
  }

  function onEnded() {
    host._state = { ...host._state, status: 'ended' };
    host.updateStatusAndButtons();
    emitComponentEvent(host, 'sbc-player-ended', {
      positionSec: host._state.positionSec,
      durationSec: host._state.durationSec,
    });
  }

  function onError() {
    host._errorMessage =
      video.error?.message ||
      `Media decode error (code ${video.error?.code ?? 'unknown'})`;
    host.updateBanners();
  }

  video.addEventListener('timeupdate', onTimeUpdate);
  video.addEventListener('loadedmetadata', onLoadedMetadata);
  video.addEventListener('play', onPlay);
  video.addEventListener('pause', onPause);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);

  return function unbindVideoEvents() {
    video.removeEventListener('timeupdate', onTimeUpdate);
    video.removeEventListener('loadedmetadata', onLoadedMetadata);
    video.removeEventListener('play', onPlay);
    video.removeEventListener('pause', onPause);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
  };
}
