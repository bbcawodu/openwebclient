import type { EventBus } from '@openwebclient/core/types';
import type { PlaybackState } from '../types.ts';

export function computeSeekState(state: PlaybackState, targetSec: number): PlaybackState {
  const clamped = Math.max(
    0,
    Math.min(state.durationSec || targetSec, targetSec),
  );
  const segments = state.item?.skipSegments || [];
  const activeSkipSegment =
    segments.find((seg) => clamped >= seg.startSec && clamped < seg.endSec) ??
    null;

  let upNextCountdownSec = 0;
  if (
    state.upNextItem &&
    state.durationSec > 0 &&
    state.durationSec - clamped <= 15
  ) {
    upNextCountdownSec = Math.max(1, Math.ceil(state.durationSec - clamped));
  }

  return {
    ...state,
    positionSec: clamped,
    activeSkipSegment,
    upNextCountdownSec,
  };
}

export function emitPlaybackEvent(
  eventBus: EventBus | null | undefined,
  eventName: string,
  state: PlaybackState,
  extra: Record<string, unknown> = {},
): void {
  if (!eventBus || !eventName) return;

  const payload = {
    itemId: state.item?.id ?? null,
    videoId: state.item?.id ?? null,
    content: state.item,
    positionSec: state.positionSec,
    durationSec: state.durationSec,
    audioLocale: state.audioTrack,
    state: { ...state },
    ...extra,
  };

  eventBus.emit(eventName, payload);
  if (eventName.startsWith('player:')) {
    eventBus.emit(`playback:${eventName.slice(7)}`, payload);
  }
}
