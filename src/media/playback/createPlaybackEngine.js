import { createInitialPlaybackState } from './initialState.js';

export function createPlaybackEngine({
  deviceContext,
  eventBus = null,
  store = null,
  maxConcurrentStreams = 4,
} = {}) {
  let state = createInitialPlaybackState(deviceContext);

  function sync(eventName, extra = {}) {
    if (store) {
      store.dispatch('PLAYHEAD/UPDATE', {
        itemId: state.item?.id ?? null,
        positionSec: state.positionSec,
        durationSec: state.durationSec,
        state: state.status,
      });
    }
    if (eventBus && eventName) {
      eventBus.emit(eventName, { state: { ...state }, ...extra });
    }
    return { ...state };
  }

  function load(
    item,
    { activeStreams = 1, upNextItem = null, playbackInfo = null } = {},
  ) {
    const limit = playbackInfo?.maxConcurrentStreams ?? maxConcurrentStreams;
    const currentStreams = playbackInfo?.activeStreams ?? activeStreams;
    if (currentStreams > limit) {
      state = { ...state, status: 'error', activeStreams: currentStreams };
      return sync('player:concurrency-limit', {
        maxConcurrentStreams: limit,
        activeStreams: currentStreams,
      });
    }

    state = {
      ...state,
      status: 'playing',
      item: playbackInfo?.skipSegments?.length
        ? { ...item, skipSegments: playbackInfo.skipSegments }
        : item,
      positionSec: item.resumeSec || 0,
      durationSec: item.durationSec || 0,
      isLive: Boolean(item.isLive),
      playMethod: playbackInfo?.playMethod || 'DirectStream',
      streamUrl: playbackInfo?.streamUrl || null,
      audioTracks: playbackInfo?.audioTracks || state.audioTracks,
      subtitleTracks: playbackInfo?.subtitleTracks || state.subtitleTracks,
      activeStreams: currentStreams,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextItem,
      upNextCountdownSec: 0,
    };
    return sync('player:loaded', { item, playbackInfo });
  }

  function seek(targetSec) {
    if (state.status === 'ad-break') {
      return sync('player:seek-blocked', { reason: 'ad-break-active' });
    }
    const clamped = Math.max(
      0,
      Math.min(state.durationSec || targetSec, targetSec),
    );
    const segments = state.item?.skipSegments || [];
    const activeSkipSegment =
      segments.find((seg) => clamped >= seg.startSec && clamped < seg.endSec) ||
      null;

    let upNextCountdownSec = 0;
    if (
      state.upNextItem &&
      state.durationSec > 0 &&
      state.durationSec - clamped <= 15
    ) {
      upNextCountdownSec = Math.max(1, Math.ceil(state.durationSec - clamped));
    }

    state = {
      ...state,
      positionSec: clamped,
      activeSkipSegment,
      upNextCountdownSec,
    };
    return sync('player:timeupdate', { positionSec: clamped });
  }

  return Object.freeze({
    getState: () => ({ ...state }),
    load,
    play() {
      if (state.status === 'ad-break') return { ...state };
      state = { ...state, status: 'playing' };
      return sync('player:play');
    },
    pause() {
      if (state.status === 'ad-break') return { ...state };
      state = { ...state, status: 'paused' };
      return sync('player:pause');
    },
    seek,
    skipActiveSegment: () =>
      state.activeSkipSegment ? seek(state.activeSkipSegment.endSec) : { ...state },
    startAdBreak(adBreak) {
      state = { ...state, status: 'ad-break', activeAdBreak: adBreak };
      return sync('player:ad-start', { adBreak });
    },
    endAdBreak() {
      const finished = state.activeAdBreak;
      state = { ...state, status: 'playing', activeAdBreak: null };
      return sync('player:ad-end', { adBreak: finished });
    },
    setAudioTrack(track) {
      state = { ...state, audioTrack: track };
      return sync('player:audio-change', { audioTrack: track });
    },
    setSubtitleTrack(track) {
      state = { ...state, subtitleTrack: track };
      return sync('player:subtitle-change', { subtitleTrack: track });
    },
    setPlaybackRate(rate) {
      const clamped = Math.max(0.5, Math.min(2, Number(rate) || 1));
      state = { ...state, playbackRate: clamped };
      return sync('player:rate-change', { playbackRate: clamped });
    },
    setSubtitleStyle(stylePatch) {
      state = { ...state, subtitleStyle: { ...state.subtitleStyle, ...stylePatch } };
      return sync('player:subtitle-style-change', {
        subtitleStyle: state.subtitleStyle,
      });
    },
    sendHeartbeat: () =>
      sync('player:heartbeat', {
        itemId: state.item?.id ?? null,
        positionSec: state.positionSec,
      }),
    complete() {
      state = { ...state, status: 'ended', positionSec: state.durationSec };
      return sync('player:ended', { upNextItem: state.upNextItem });
    },
  });
}
