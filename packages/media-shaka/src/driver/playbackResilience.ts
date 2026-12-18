import type { EventBus } from '@openwebclient/core/types';
import type { VideoElementLike } from '@openwebclient/media-core/types';

/** Result returned by `attemptAutoplayWithFallback` describing playback start or policy block. */
export interface AutoplayAttemptResult {
  readonly started: boolean;
  readonly mutedFallback: boolean;
  readonly blockedReason: string | null;
}

/**
 * Attempts `video.play()` and surfaces `NotAllowedError` instead of swallowing it silently,
 * optionally retrying muted on Safari/iOS/Chromium autoplay-restricted hosts.
 */
export async function attemptAutoplayWithFallback(
  video: VideoElementLike & { muted?: boolean },
  options: { eventBus?: EventBus | null; fallbackMutedAutoplay?: boolean } = {},
): Promise<AutoplayAttemptResult> {
  if (typeof video.play !== 'function') {
    return { started: false, mutedFallback: false, blockedReason: null };
  }

  try {
    await video.play();
    return { started: true, mutedFallback: false, blockedReason: null };
  } catch (err: unknown) {
    const reason = err instanceof Error ? err.name || err.message : String(err);
    options.eventBus?.emit('video:autoplay-blocked', { reason });

    if (options.fallbackMutedAutoplay) {
      try {
        video.muted = true;
        await video.play();
        options.eventBus?.emit('video:autoplay-muted-fallback', { reason });
        return { started: true, mutedFallback: true, blockedReason: reason };
      } catch {
        // Muted fallback also blocked; surface blocked result cleanly.
      }
    }

    return { started: false, mutedFallback: false, blockedReason: reason };
  }
}

/** Sliding-window cap preventing Smart TV hardware decoders from looping gap-jumps forever. */
export interface GapJumpGuard {
  allowJump(): boolean;
  reset(): void;
}

/** Creates a sliding-window guard capping MSE buffered gap jumps per window. */
export function createGapJumpGuard(options: {
  maxJumps?: number;
  windowMs?: number;
  now?: () => number;
} = {}): GapJumpGuard {
  const maxJumps = options.maxJumps ?? 3;
  const windowMs = options.windowMs ?? 10_000;
  const now = options.now ?? (() => Date.now());
  const timestamps: number[] = [];

  return Object.freeze({
    allowJump(): boolean {
      const t = now();
      while (timestamps.length > 0 && t - (timestamps[0] ?? 0) > windowMs) timestamps.shift();
      if (timestamps.length >= maxJumps) return false;
      timestamps.push(t);
      return true;
    },
    reset(): void {
      timestamps.length = 0;
    },
  });
}

/** Bounded stall watchdog signaling when a TV hardware decoder freezes with no progress. */
export interface StallWatchdog {
  arm(currentTimeSec: number): void;
  clear(): void;
}

/** Creates a clean timer watchdog that fires if playback remains stalled past `timeoutMs`. */
export function createStallWatchdog(options: {
  timeoutMs?: number;
  onStallTimeout: (stalledAtSec: number) => void;
}): StallWatchdog {
  const timeoutMs = options.timeoutMs ?? 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function clear(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  return Object.freeze({
    arm(currentTimeSec: number): void {
      if (timeoutMs <= 0 || timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        options.onStallTimeout(currentTimeSec);
      }, timeoutMs);
    },
    clear,
  });
}

/** Selects matching native `<video>` `TextTrack` by language/label, disabling all non-selected tracks. */
export function selectNativeVideoTextTrack(video: VideoElementLike, lang: string): void {
  const raw = (video as { textTracks?: ArrayLike<{ kind?: string; language?: string; label?: string; mode: string }> }).textTracks;
  const list = Array.from(raw ?? []).filter((t) => !t.kind || t.kind === 'subtitles' || t.kind === 'captions');
  if (!list.length) return;

  const norm = (lang || '').toLowerCase();
  const target = !norm || norm === 'off' ? null
    : list.find((t) => String(t.language || '').toLowerCase() === norm || String(t.label || '').toLowerCase() === norm) ??
      list.find((t) => String(t.language || '').toLowerCase().split('-')[0] === norm.split('-')[0]) ?? list[0];

  for (const t of list) t.mode = t === target ? 'showing' : 'disabled';
}

/** Releases `<video>` media pipeline (`TextTrack` cues, `pause`, `src=''`, `removeAttribute('src')`, `load()`) safely. */
export function resetVideoElementPipeline(video: VideoElementLike): void {
  try {
    const rawTracks = (video as { textTracks?: ArrayLike<{ mode: string; cues?: ArrayLike<unknown> | null; removeCue?(c: unknown): void }> }).textTracks;
    for (const track of Array.from(rawTracks ?? [])) {
      track.mode = 'disabled';
      if (track.cues && typeof track.removeCue === 'function') {
        for (const cue of Array.from(track.cues)) track.removeCue(cue);
      }
    }
  } catch { /* ignore synthetic textTrack cleanup errors */ }

  try { video.pause?.(); } catch { /* ignore synthetic mock pause errors */ }
  try {
    if ('src' in video) video.src = '';
    (video as { removeAttribute?(name: string): void }).removeAttribute?.('src');
    (video as { load?(): void }).load?.();
  } catch { /* ignore synthetic mock reset errors */ }
}
