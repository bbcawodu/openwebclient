/**
 * Hardware-profile-aware, event-driven media playback controller.
 * Covers adaptive bitrate caps, MSE/DRM config generation, skip segments,
 * trickplay scrubbing cues, ad break state, up-next end-slate countdown,
 * concurrent-stream limit guards, and keep-alive heartbeats — in plain JS.
 */

export function createTrickplayIndex(cues = []) {
  const sorted = [...cues].sort((a, b) => a.startSec - b.startSec);

  function getThumbnailAt(positionSec) {
    let match = null;
    for (const cue of sorted) {
      if (positionSec >= cue.startSec && positionSec < cue.endSec) {
        match = cue;
        break;
      }
    }
    return match;
  }

  return Object.freeze({ cues: sorted, getThumbnailAt });
}

export function createPlaybackEngine({
  deviceContext,
  eventBus = null,
  store = null,
  maxConcurrentStreams = 4,
} = {}) {
  const profile = deviceContext?.playbackProfile || {
    maxBitrateKbps: 12000,
    bufferGoalSec: 20,
    gapJumpToleranceSec: 0.4,
    lowMemoryMode: false,
    drmSystems: ['com.widevine.alpha'],
  };

  let state = {
    status: 'idle', // idle | loading | playing | paused | buffering | ad-break | ended | error
    item: null,
    positionSec: 0,
    durationSec: 0,
    playbackRate: 1,
    audioTrack: 'en-US',
    subtitleTrack: 'off',
    isLive: false,
    activeSkipSegment: null,
    activeAdBreak: null,
    upNextItem: null,
    upNextCountdownSec: 0,
    activeStreams: 0,
    hardwareConfig: {
      maxBitrateKbps: profile.maxBitrateKbps,
      bufferGoalSec: profile.bufferGoalSec,
      gapJumpToleranceSec: profile.gapJumpToleranceSec,
      lowMemoryMode: profile.lowMemoryMode,
      preferredDrm: profile.drmSystems[0] || null,
    },
  };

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

  function load(item, { activeStreams = 1, upNextItem = null } = {}) {
    if (activeStreams > maxConcurrentStreams) {
      state = { ...state, status: 'error', activeStreams };
      return sync('player:concurrency-limit', {
        maxConcurrentStreams,
        activeStreams,
      });
    }

    state = {
      ...state,
      status: 'playing',
      item,
      positionSec: item.resumeSec || 0,
      durationSec: item.durationSec || 0,
      isLive: Boolean(item.isLive),
      activeStreams,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextItem,
      upNextCountdownSec: 0,
    };
    return sync('player:loaded', { item });
  }

  function play() {
    if (state.status === 'ad-break') return { ...state };
    state = { ...state, status: 'playing' };
    return sync('player:play');
  }

  function pause() {
    if (state.status === 'ad-break') return { ...state };
    state = { ...state, status: 'paused' };
    return sync('player:pause');
  }

  function seek(targetSec) {
    if (state.status === 'ad-break') {
      return sync('player:seek-blocked', { reason: 'ad-break-active' });
    }
    const clamped = Math.max(0, Math.min(state.durationSec || targetSec, targetSec));
    const segments = state.item?.skipSegments || [];
    const activeSkipSegment =
      segments.find((seg) => clamped >= seg.startSec && clamped < seg.endSec) || null;

    let upNextCountdownSec = 0;
    if (state.upNextItem && state.durationSec > 0 && state.durationSec - clamped <= 15) {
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

  function skipActiveSegment() {
    if (!state.activeSkipSegment) return { ...state };
    const skipped = state.activeSkipSegment;
    return seek(skipped.endSec);
  }

  function startAdBreak(adBreak) {
    state = { ...state, status: 'ad-break', activeAdBreak: adBreak };
    return sync('player:ad-start', { adBreak });
  }

  function endAdBreak() {
    const finished = state.activeAdBreak;
    state = { ...state, status: 'playing', activeAdBreak: null };
    return sync('player:ad-end', { adBreak: finished });
  }

  function setAudioTrack(track) {
    state = { ...state, audioTrack: track };
    return sync('player:audio-change', { audioTrack: track });
  }

  function setSubtitleTrack(track) {
    state = { ...state, subtitleTrack: track };
    return sync('player:subtitle-change', { subtitleTrack: track });
  }

  function sendHeartbeat() {
    return sync('player:heartbeat', {
      itemId: state.item?.id ?? null,
      positionSec: state.positionSec,
    });
  }

  function complete() {
    state = { ...state, status: 'ended', positionSec: state.durationSec };
    return sync('player:ended', { upNextItem: state.upNextItem });
  }

  return Object.freeze({
    getState: () => ({ ...state }),
    load,
    play,
    pause,
    seek,
    skipActiveSegment,
    startAdBreak,
    endAdBreak,
    setAudioTrack,
    setSubtitleTrack,
    sendHeartbeat,
    complete,
  });
}
