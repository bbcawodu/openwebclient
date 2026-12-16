import type { MediaItem } from '@openwebclient/backend-contract/types';
import type { EventBus, ReactiveStore } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import type {
  LoadPlaybackOptions,
  PlaybackEngine,
  PlaybackState,
  SubtitleStyleOptions,
} from '../types.ts';
import { createInitialPlaybackState } from './initialState.ts';
import { computeSeekState, emitPlaybackEvent } from './playbackHelpers.ts';

/** Dependency injection and stream concurrency options for the playback state engine. */
export interface CreatePlaybackEngineOptions {
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
  maxConcurrentStreams?: number;
}

export function createPlaybackEngine({
  deviceContext,
  eventBus = null,
  store = null,
  maxConcurrentStreams = 4,
}: CreatePlaybackEngineOptions = {}): PlaybackEngine {
  let state: PlaybackState = createInitialPlaybackState(deviceContext);

  function sync(eventName: string, extra: Record<string, unknown> = {}): PlaybackState {
    if (store) {
      store.dispatch('PLAYHEAD/UPDATE', {
        itemId: state.item?.id ?? null,
        positionSec: state.positionSec,
        durationSec: state.durationSec,
        state: state.status,
      });
    }
    emitPlaybackEvent(eventBus, eventName, state, extra);
    return { ...state };
  }

  function load(
    item: Partial<MediaItem> & { id: string },
    { activeStreams = 1, upNextItem = null, playbackInfo = null }: LoadPlaybackOptions = {},
  ): PlaybackState {
    const limit = playbackInfo?.maxConcurrentStreams ?? maxConcurrentStreams;
    const currentStreams = playbackInfo?.activeStreams ?? activeStreams;
    if (currentStreams > limit) {
      state = { ...state, status: 'error', activeStreams: currentStreams };
      return sync('player:concurrency-limit', { maxConcurrentStreams: limit, activeStreams: currentStreams });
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

  function seek(targetSec: number): PlaybackState {
    if (state.status === 'ad-break') {
      return sync('player:seek-blocked', { reason: 'ad-break-active' });
    }
    state = computeSeekState(state, targetSec);
    return sync('player:timeupdate', { positionSec: state.positionSec });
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
    skipActiveSegment() {
      if (!state.activeSkipSegment) return { ...state };
      const skipped = state.activeSkipSegment;
      const next = seek(skipped.endSec);
      sync('player:skip', { segment: skipped, targetSec: skipped.endSec });
      return next;
    },
    stop() {
      const stoppedItemId = state.item?.id ?? null;
      const stoppedAtSec = state.positionSec;
      state = {
        ...state,
        status: 'idle',
        activeSkipSegment: null,
        activeAdBreak: null,
        upNextCountdownSec: 0,
      };
      return sync('player:stopped', { stoppedItemId, stoppedAtSec });
    },
    startAdBreak(adBreak: Record<string, unknown>) {
      state = { ...state, status: 'ad-break', activeAdBreak: adBreak };
      return sync('player:ad-start', { adBreak });
    },
    endAdBreak() {
      const finished = state.activeAdBreak;
      state = { ...state, status: 'playing', activeAdBreak: null };
      return sync('player:ad-end', { adBreak: finished });
    },
    setAudioTrack(track: string) {
      state = { ...state, audioTrack: track };
      return sync('player:audio-change', { audioTrack: track });
    },
    setSubtitleTrack(track: string) {
      state = { ...state, subtitleTrack: track };
      return sync('player:subtitle-change', { subtitleTrack: track });
    },
    setPlaybackRate(rate: number) {
      const clamped = Math.max(0.5, Math.min(2, Number(rate) || 1));
      state = { ...state, playbackRate: clamped };
      return sync('player:rate-change', { playbackRate: clamped });
    },
    setSubtitleStyle(stylePatch: Partial<SubtitleStyleOptions>) {
      state = { ...state, subtitleStyle: { ...state.subtitleStyle, ...stylePatch } };
      return sync('player:subtitle-style-change', { subtitleStyle: state.subtitleStyle });
    },
    sendHeartbeat: () =>
      sync('player:heartbeat', { itemId: state.item?.id ?? null, positionSec: state.positionSec }),
    complete() {
      state = { ...state, status: 'ended', positionSec: state.durationSec };
      return sync('player:ended', { upNextItem: state.upNextItem });
    },
  });
}
